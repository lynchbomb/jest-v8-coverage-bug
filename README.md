# V8 Coverage Branch Map Inconsistency

Minimal reproduction for a bug where V8's coverage provider produces **non-deterministic branch maps** for the same source file depending on which test files import it.

Related issues:
- https://github.com/nodejs/node/issues/51251
- https://github.com/jestjs/jest/issues/14766
- https://github.com/jestjs/jest/issues/14764

## The Bug

When using `coverageProvider: 'v8'`, the branch map structure (total number of branches, not just hit counts) for a source file **changes depending on which test file imports it**. Different callers cause V8 to JIT-compile the code differently, producing different branch structures in coverage data.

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
|---|---|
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

## Environment

- Node.js v24.13.0 (known affected: >= 20.10.0, safe: 20.9.0)
- Jest 29.7.0
- `coverageProvider: 'v8'`

## Workarounds

1. Use `coverageProvider: 'babel'` instead of `'v8'`
2. Pin Node.js to 20.9.0
3. Run each test file individually and merge with istanbul-lib-coverage (branch maps may still differ)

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
