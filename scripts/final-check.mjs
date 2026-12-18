import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {resolve, dirname, relative} from 'node:path';
import {sectionErrors} from './report-lib.mjs';

const reports = spawnSync(process.execPath, ['scripts/validate.mjs'], {
  env: {...process.env, REQUIRED_WEEK: '17'}, stdio: 'inherit',
});
if (reports.status !== 0) process.exit(reports.status || 1);

const errors = sectionErrors(readFileSync('reports/final-report.md', 'utf8'), [
  'Fork URL and Final Commit Hash', 'Demonstrated Level and Functionality',
  'Setup and Execution', 'Architecture and Decisions', 'Evaluation Results and Limitations',
  'Tool Selection Evidence (C/A)', 'State, Multi-step Trace, and Guardrails (A)',
  'Research Paper and Presentation (A)', 'AI Assistance Disclosure',
]);
const evidence = JSON.parse(readFileSync('reports/evidence/final-evaluation.json', 'utf8'));
const definitions = JSON.parse(readFileSync('data/evaluation-cases.json', 'utf8'));
if (evidence.summary.total !== definitions.length || evidence.summary.failed !== 0
    || evidence.summary.passed !== definitions.length || evidence.results.length !== definitions.length
    || !definitions.every(item => evidence.results.some(result => result.id === item.id && result.status === 'passed'))) {
  errors.push('Final evaluation evidence is incomplete or contains failures.');
}
const tests = readFileSync('reports/evidence/final-tests.txt', 'utf8');
if (!/tests\s+82\b/.test(tests) || !/pass\s+82\b/.test(tests) || !/fail\s+0\b/.test(tests)) {
  errors.push('Final test output must record all 82 tests passing.');
}
const markdown = ['README.md', 'COURSE.md', 'A.md', 'C.md', 'D.md',
  ...['docs', 'reports'].flatMap(folder => readdirSync(folder).filter(name => name.endsWith('.md')).map(name => `${folder}/${name}`))];
for (const file of markdown) {
  const content = readFileSync(file, 'utf8');
  for (const match of content.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
    const destination = match[1].replace(/^<|>$/g, '').split('#')[0];
    if (!destination || /^[a-z]+:/i.test(destination)) continue;
    const target = resolve(dirname(file), decodeURIComponent(destination));
    if (relative(process.cwd(), target).startsWith('..') || !existsSync(target)) {
      errors.push(`Broken local link in ${file}: ${destination}`);
    }
  }
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log('Final package checks passed: reports, final report, documentation links, and recorded evidence.');
}
