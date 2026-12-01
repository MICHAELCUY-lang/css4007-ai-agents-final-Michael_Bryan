import {mkdir, writeFile} from 'node:fs/promises';
import {runStudyAgent} from '../src/study-agent.mjs';
import {createStudyTools} from '../src/study-tools.mjs';
import {defaultModel} from '../src/model-client.mjs';
import {validatePlan} from '../src/plan-validation.mjs';

const baseUrl = process.env.OLLAMA_URL || 'http://127.0.0.1:11434';
const response = await fetch(new URL('/api/version', baseUrl), {signal: AbortSignal.timeout(5_000)});
if (!response.ok) throw new Error('A running Ollama server is required.');
const evidence = {
  checked_at: new Date().toISOString(), model: process.env.LLM_MODEL || defaultModel,
  ollama_version: (await response.json()).version, results: [],
};
const cases = [
  {name: 'validated-schedule', request: 'Create a validated study schedule for my assignments from 2026-12-01 to 2026-12-03.', file: 'week-14.json', schedule: true, status: 'completed', scheduled: 240, remaining: 0},
  {name: 'validated-schedule-indonesian', request: 'Buat jadwal belajar tugas saya dari 2026-12-01 sampai 2026-12-03 berdasarkan tugas dan waktu tersedia.', file: 'week-14.json', schedule: true, status: 'completed', scheduled: 240, remaining: 0},
  {name: 'limited-and-unknown-time', request: 'Create a validated study schedule for my assignments from 2026-12-01 to 2026-12-03.', file: 'week-14-limited.json', schedule: true, status: 'completed', scheduled: 30, remaining: 210, unknown: '2026-12-03'},
  {name: 'unknown-assignment-coverage', request: 'Create a validated study schedule from 2026-12-04 to 2026-12-05.', file: 'week-14.json', schedule: true, status: 'blocked', error: 'INCOMPLETE_ASSIGNMENT_COVERAGE'},
  {name: 'unavailable-data', request: 'Create a validated study schedule from 2026-12-01 to 2026-12-03.', file: 'missing-week-14-file.json', schedule: true, status: 'failed', error: 'DATA_UNAVAILABLE'},
  {name: 'general-without-tools', request: 'Give two general tips for staying focused while studying. Do not look up my personal data.', file: 'missing-week-14-file.json', schedule: false, status: 'completed', noTools: true},
];
for (const item of cases) {
  const started = performance.now();
  const events = [];
  let result;
  try {
    result = await runStudyAgent(item.request, {
      schedule: item.schedule,
      tools: createStudyTools({dataFile: new URL(`../data/${item.file}`, import.meta.url)}),
      onEvent: event => events.push(event),
    });
    if (result.status !== item.status) throw new Error(`Expected ${item.status}; received ${result.status}.`);
    if (item.scheduled !== undefined) {
      if (!result.plan || result.plan.totals.scheduled_minutes !== item.scheduled
          || result.plan.totals.remaining_minutes !== item.remaining) throw new Error('Unexpected allocation totals.');
      const names = new Set(events.filter(event => event.type === 'tool_result' && event.result.ok).map(event => event.name));
      if (!names.has('list_assignments') || !names.has('get_study_capacity')) throw new Error('Both successful tools are required.');
      validatePlan({sessions: result.plan.sessions}, result.plan_data);
    } else if (result.plan) throw new Error('An unexpected schedule was accepted.');
    if (item.unknown && !result.plan.unknown_dates.includes(item.unknown)) throw new Error('Missing availability was lost.');
    if (item.error && result.schedule_error?.code !== item.error
        && !result.errors?.some(error => error.code === item.error)) throw new Error('Expected error code was not returned.');
    if (item.noTools && result.tool_calls !== 0) throw new Error('General advice unexpectedly called a tool.');
    evidence.results.push({...result, name: item.name, request: item.request, status: 'passed', duration_ms: Math.round(performance.now() - started), outcome: result.status});
    console.log(`PASS ${item.name}`);
  } catch (error) {
    evidence.results.push({name: item.name, request: item.request, status: 'failed', duration_ms: Math.round(performance.now() - started), error: error.message, trace: events});
    console.error(`FAIL ${item.name}: ${error.message}`);
    process.exitCode = 1;
  }
}
await mkdir(new URL('../reports/evidence/', import.meta.url), {recursive: true});
await writeFile(new URL('../reports/evidence/week-14-live-workflow.json', import.meta.url), JSON.stringify(evidence, null, 2) + '\n');
console.log('Saved reports/evidence/week-14-live-workflow.json');
