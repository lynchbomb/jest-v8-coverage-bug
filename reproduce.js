/**
 * Reproduction: V8 coverage degradation with --runInBand
 *
 * Runs the full test suite three ways:
 *   1. Each test file individually (baseline -- merge results for "expected" coverage)
 *   2. All tests with --runInBand (single process, sequential, V8 profiler restarts)
 *   3. All tests with parallel workers (separate processes, independent V8 profilers)
 *
 * If the Node.js V8 inspector bug (nodejs/node#51251) is present:
 *   - --runInBand coverage will differ from individual/parallel runs
 *   - shared.js (imported by ALL modules) is most likely to show degraded coverage
 *     because V8 profiler restarts lose track of cached module coverage
 *
 * See: https://github.com/nodejs/node/issues/51251
 *      https://github.com/jestjs/jest/issues/14766
 */
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// All test files to run
const TEST_FILES = fs.readdirSync(path.join(__dirname, 'src', '__tests__'))
  .filter(f => f.endsWith('.test.js'))
  .sort();

const SOURCE_FILES = fs.readdirSync(path.join(__dirname, 'src'))
  .filter(f => f.endsWith('.js') && !f.endsWith('.test.js'))
  .sort();

function clean() {
  for (const entry of fs.readdirSync(__dirname)) {
    if (entry.startsWith('coverage-')) {
      fs.rmSync(path.join(__dirname, entry), { recursive: true, force: true });
    }
  }
}

function runJest(label, args) {
  const cmd = `npx jest ${args} --silent 2>&1`;
  process.stdout.write(`  ${label}...`);
  try {
    execSync(cmd, { cwd: __dirname, stdio: 'pipe', timeout: 60000 });
    console.log(' done');
  } catch (e) {
    console.log(' done (non-zero exit)');
  }
}

function loadCoverage(dir) {
  const file = path.join(__dirname, dir, 'coverage-final.json');
  if (!fs.existsSync(file)) return null;
  const raw = JSON.parse(fs.readFileSync(file, 'utf-8'));
  const normalized = {};
  for (const [filePath, data] of Object.entries(raw)) {
    normalized[path.basename(filePath)] = data;
  }
  return normalized;
}

function mergeCoverages(coverages) {
  // Merge by taking max hit counts per statement/branch/function
  const merged = {};
  for (const cov of coverages) {
    if (!cov) continue;
    for (const [file, data] of Object.entries(cov)) {
      if (!merged[file]) {
        merged[file] = JSON.parse(JSON.stringify(data));
        continue;
      }
      const m = merged[file];
      // Merge statements: take max hit count
      for (const [k, v] of Object.entries(data.s)) {
        m.s[k] = Math.max(m.s[k] || 0, v);
      }
      // Merge branches: take max per branch arm
      for (const [k, arr] of Object.entries(data.b)) {
        if (!m.b[k]) { m.b[k] = [...arr]; continue; }
        for (let i = 0; i < arr.length; i++) {
          m.b[k][i] = Math.max(m.b[k][i] || 0, arr[i]);
        }
      }
      // Merge functions: take max
      for (const [k, v] of Object.entries(data.f)) {
        m.f[k] = Math.max(m.f[k] || 0, v);
      }
    }
  }
  return merged;
}

function summarize(coverage) {
  const result = {};
  for (const [file, data] of Object.entries(coverage)) {
    const s = Object.values(data.s);
    const bFlat = Object.values(data.b).flat();
    const f = Object.values(data.f);
    result[file] = {
      stmtHit: s.filter(v => v > 0).length,
      stmtTotal: s.length,
      branchHit: bFlat.filter(v => v > 0).length,
      branchTotal: bFlat.length,
      fnHit: f.filter(v => v > 0).length,
      fnTotal: f.length,
    };
  }
  return result;
}

function printTable(label, summary) {
  console.log(`\n  ${label}:`);
  const files = Object.keys(summary).sort();
  console.log(`  ${'File'.padEnd(20)} Stmts       Branches    Fns`);
  console.log(`  ${''.padEnd(20)} ${''.padEnd(11)} ${''.padEnd(11)} ${''.padEnd(6)}`);
  for (const file of files) {
    const s = summary[file];
    const stmts = `${s.stmtHit}/${s.stmtTotal}`.padEnd(11);
    const branches = `${s.branchHit}/${s.branchTotal}`.padEnd(11);
    const fns = `${s.fnHit}/${s.fnTotal}`.padEnd(6);
    console.log(`  ${file.padEnd(20)} ${stmts} ${branches} ${fns}`);
  }
}

// ---- Main ----
console.log(`Node ${process.version} | Jest ${require('jest/package.json').version}`);
console.log(`Source files: ${SOURCE_FILES.join(', ')}`);
console.log(`Test files: ${TEST_FILES.length}\n`);

clean();

// 1. Run each test file individually
console.log('Step 1: Running each test file individually...');
const individualCoverages = [];
for (const testFile of TEST_FILES) {
  const dir = `coverage-individual-${testFile.replace('.test.js', '')}`;
  runJest(testFile, `--coverage --coverageDirectory=${dir} src/__tests__/${testFile}`);
  individualCoverages.push(loadCoverage(dir));
}

// 2. Run all with --runInBand
console.log('\nStep 2: Running all tests with --runInBand...');
runJest('all (--runInBand)', '--coverage --coverageDirectory=coverage-runinband --runInBand');

// 3. Run all with parallel workers
console.log('\nStep 3: Running all tests with parallel workers...');
runJest('all (parallel)', '--coverage --coverageDirectory=coverage-parallel');

// ---- Compare ----
const merged = mergeCoverages(individualCoverages);
const runinband = loadCoverage('coverage-runinband');
const parallel = loadCoverage('coverage-parallel');

const mergedSummary = summarize(merged);
const runinbandSummary = summarize(runinband);
const parallelSummary = summarize(parallel);

console.log('\n\n========== COVERAGE COMPARISON ==========');
printTable('Individual runs (merged baseline)', mergedSummary);
printTable('--runInBand (single process)', runinbandSummary);
printTable('Parallel workers (separate processes)', parallelSummary);

// ---- Diff ----
let hasBug = false;
const diffs = [];

console.log('\n\n========== ANALYSIS ==========\n');

// Compare runInBand vs merged individual (the definitive comparison)
for (const file of SOURCE_FILES) {
  const exp = mergedSummary[file];
  const rib = runinbandSummary[file];
  const par = parallelSummary[file];
  if (!exp || !rib) continue;

  const issues = [];

  // Check if runInBand has FEWER hits than expected
  if (rib.stmtHit < exp.stmtHit) issues.push(`stmts: ${exp.stmtHit} -> ${rib.stmtHit}`);
  if (rib.branchHit < exp.branchHit) issues.push(`branches: ${exp.branchHit} -> ${rib.branchHit}`);
  if (rib.fnHit < exp.fnHit) issues.push(`fns: ${exp.fnHit} -> ${rib.fnHit}`);

  // Check if runInBand has DIFFERENT totals (branch map inconsistency)
  if (rib.stmtTotal !== exp.stmtTotal) issues.push(`stmt MAP changed: ${exp.stmtTotal} -> ${rib.stmtTotal}`);
  if (rib.branchTotal !== exp.branchTotal) issues.push(`branch MAP changed: ${exp.branchTotal} -> ${rib.branchTotal}`);

  // Check if runInBand differs from parallel
  const ribVsPar = [];
  if (rib.stmtHit !== par.stmtHit) ribVsPar.push(`stmts ${par.stmtHit} -> ${rib.stmtHit}`);
  if (rib.branchHit !== par.branchHit) ribVsPar.push(`branches ${par.branchHit} -> ${rib.branchHit}`);
  if (rib.branchTotal !== par.branchTotal) ribVsPar.push(`branch count ${par.branchTotal} -> ${rib.branchTotal}`);

  if (issues.length > 0 || ribVsPar.length > 0) {
    hasBug = true;
    console.log(`  ${file}: DEGRADED`);
    if (issues.length) console.log(`    vs individual: ${issues.join(', ')}`);
    if (ribVsPar.length) console.log(`    vs parallel:   ${ribVsPar.join(', ')}`);
    diffs.push({ file, issues, ribVsPar });
  } else {
    console.log(`  ${file}: OK`);
  }
}

// Show per-run branch counts for shared.js (the key evidence)
console.log('\n========== BRANCH MAP INCONSISTENCY (shared.js) ==========\n');
console.log('  The same source file reports different branch totals depending on caller:');
console.log('');
for (let i = 0; i < TEST_FILES.length; i++) {
  const cov = individualCoverages[i];
  if (!cov || !cov['shared.js']) continue;
  const b = Object.values(cov['shared.js'].b).flat();
  const hit = b.filter(v => v > 0).length;
  console.log(`  ${TEST_FILES[i].padEnd(25)} branches: ${hit}/${b.length}`);
}
if (runinband && runinband['shared.js']) {
  const b = Object.values(runinband['shared.js'].b).flat();
  console.log(`  ${'all (--runInBand)'.padEnd(25)} branches: ${b.filter(v=>v>0).length}/${b.length}`);
}
if (parallel && parallel['shared.js']) {
  const b = Object.values(parallel['shared.js'].b).flat();
  console.log(`  ${'all (parallel)'.padEnd(25)} branches: ${b.filter(v=>v>0).length}/${b.length}`);
}

console.log('');
if (hasBug) {
  console.log('BUG CONFIRMED: V8 coverage branch maps are non-deterministic.');
  console.log('The same source file gets different branch structures depending on which');
  console.log('test files import it and how V8 JIT-compiles the code.');
  console.log('');
  console.log('Root cause: Node.js V8 inspector API (nodejs/node#51251).');
  console.log('See also: jestjs/jest#14766, jestjs/jest#14764');
  process.exit(1);
} else {
  console.log('No coverage difference detected.');
  console.log(`Tested on Node ${process.version} -- known affected: Node >= 20.10.0.`);
  process.exit(0);
}
