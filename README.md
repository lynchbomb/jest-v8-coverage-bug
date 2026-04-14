# V8 Coverage Branch Map Inconsistency

Minimal reproduction for a bug where V8's coverage provider produces **non-deterministic branch maps** for the same source file depending on which test files import it.

## Related Issues

- [nodejs/node#51251](https://github.com/nodejs/node/issues/51251) -- V8 coverage regression in Node >= 20.10.0
- [jestjs/jest#14766](https://github.com/jestjs/jest/issues/14766)
- [jestjs/jest#14764](https://github.com/jestjs/jest/issues/14764)

## The Bug

When using `coverageProvider: 'v8'`, the **branch map structure** (total number of branches, not just hit counts) for a source file changes depending on which test file imports it. Different callers cause V8 to JIT-compile the code differently, producing different branch structures in coverage data.

This means:

- Coverage percentages for the same file are not comparable across different test runs
- Merging coverage from separate runs produces incorrect results (branch maps don't align)
- Files can show 0% coverage when coverage data from one run overwrites another with an incompatible branch map

## Reproduce

```bash
npm install
npm run reproduce
```

This runs 8 test files that all import a shared module (`src/shared.js`), then compares `coverage-final.json` from:

1. Each test file run individually (8 separate runs)
2. All tests with `--runInBand` (single process)
3. All tests with parallel workers (separate processes)

## Expected

`shared.js` should have the same branch map structure (same total number of branches) regardless of which test file imports it.

## Actual

`shared.js` reports a different branch count in every single run:

| Test importing shared.js | Branch total |
| --- | --- |
| aggregator.test.js | 19 |
| calculator.test.js | 15 |
| encoder.test.js | 15 |
| formatter.test.js | 11 |
| matcher.test.js | 13 |
| parser.test.js | 11 |
| transform.test.js | 11 |
| validator.test.js | 12 |
| All 8 (--runInBand) | 25 |
| All 8 (parallel) | 25 |

The branch MAP itself is non-deterministic, not just the hit counts.

## Root Cause Analysis

The bug involves four layers of the Jest V8 coverage pipeline compounding:

### Layer 1: V8 JIT produces non-deterministic coverage maps

V8's JIT compiler produces different internal code structures depending on call-site context. When `shared.js` is imported by `calculator.js` (which calls `coerce()` with numbers and strings), V8 compiles `coerce()` differently than when it's imported by `formatter.js` (which calls it with objects and arrays). This means `Profiler.takePreciseCoverage` returns **structurally different branch maps** for the same source file -- different total branch counts, not just different hit counts.

This is a known behavioral change in Node.js starting with v20.10.0 ([nodejs/node#51251](https://github.com/nodejs/node/issues/51251)).

### Layer 2: `collect-v8-coverage` stops and restarts the profiler per test file

[`collect-v8-coverage@1.0.1`](https://www.npmjs.com/package/collect-v8-coverage) (used by Jest) creates a new V8 inspector `Session` per test file. The lifecycle for each test is:

```
session.connect()
Profiler.enable
Profiler.startPreciseCoverage({ callCount: true, detailed: true })
  ... test runs ...
Profiler.takePreciseCoverage  →  grab results
Profiler.stopPreciseCoverage  →  V8 discards coverage state
Profiler.disable
// session.disconnect() is NEVER called
```

The `stopPreciseCoverage` call tells V8 to discard its coverage tracking state. When the next test starts a new session and calls `startPreciseCoverage`, modules that were already compiled and cached from the previous test are **not re-instrumented**. V8 returns coverage entries for those cached scripts but with degraded granularity or different range boundaries.

### Layer 3: `--runInBand` shares one V8 isolate across all tests

With `--runInBand`, all test files run sequentially in the same Node.js process. Every test shares the same V8 isolate and its module compilation cache. This means:

1. Test A runs -- V8 compiles `shared.js` with coverage instrumentation
2. `stopPreciseCoverage` fires -- V8 discards the coverage tracking
3. Test B starts -- `startPreciseCoverage` re-enables tracking, but `shared.js` is already in V8's compilation cache
4. V8 does not re-instrument the cached bytecode -- `takePreciseCoverage` returns coverage with different branch structure

Without `--runInBand`, each test runs in its own worker process with its own V8 isolate, so compilation caches don't carry over. That's why parallel runs get consistent (though not necessarily correct) branch maps.

### Layer 4: `@bcoe/v8-coverage` merge silently drops data

When Jest merges coverage from multiple test files, [`@bcoe/v8-coverage`](https://www.npmjs.com/package/@bcoe/v8-coverage)'s `mergeScriptCovs` has a granularity preference that can silently discard data:

```typescript
// @bcoe/v8-coverage/dist/lib/_src/merge.ts:80-91
if (funcCovs === undefined ||
    (!funcCovs[0].isBlockCoverage && funcCov.isBlockCoverage)) {
  // Block-level REPLACES function-level: resets the array
  funcCovs = [];
  rangeToFuncs.set(rootRange, funcCovs);
} else if (funcCovs[0].isBlockCoverage && !funcCov.isBlockCoverage) {
  // Function-level is silently DROPPED when block-level exists
  continue;
}
```

When V8 returns a mix of block-level and function-level coverage for the same function across different tests (due to the cached bytecode issue), this merge logic can discard valid coverage data depending on which test's results arrive first. Additionally, when V8 returns block-level coverage with zero counts (rather than function-level), the differing range boundaries between the stale and fresh coverage can corrupt the range tree merge.

## Environment

- Node.js v24.13.0 (known affected: >= 20.10.0, known safe: 20.9.0)
- Jest 29.7.0
- `coverageProvider: 'v8'`

## The Fix

The root cause within Jest's control is Layer 2: `collect-v8-coverage` stopping and restarting the V8 profiler between test files. The fix is to **keep a single coverage session alive for the entire Jest run**:

- Call `startPreciseCoverage` once at the beginning
- Call `takePreciseCoverage` between tests (as a snapshot, without stopping)
- Call `stopPreciseCoverage` only when the run is complete

This avoids the stop/start cycle that causes V8 to lose track of cached module coverage.

### Workarounds

1. Use `coverageProvider: 'babel'` instead of `'v8'` (Istanbul instrumentation is deterministic)
2. Pin Node.js to 20.9.0 (last version before the V8 behavioral change)
3. Use `NODE_V8_COVERAGE` env var instead of Jest's inspector-based collection (V8 writes raw coverage to disk on process exit, bypassing the per-test session lifecycle)

## Structure

```
src/
  shared.js          -- Shared utility imported by all modules (the stress point)
  calculator.js      -- Imports shared.js
  validator.js       -- Imports shared.js
  formatter.js       -- Imports shared.js
  parser.js          -- Imports shared.js
  transform.js       -- Imports shared.js
  encoder.js         -- Imports shared.js
  matcher.js         -- Imports shared.js
  aggregator.js      -- Imports shared.js
  __tests__/         -- One test file per module (8 total)
```
