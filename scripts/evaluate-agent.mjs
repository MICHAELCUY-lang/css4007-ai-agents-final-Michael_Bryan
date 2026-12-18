import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {runStudyAgent} from '../src/study-agent.mjs';
import {createStudyTools} from '../src/study-tools.mjs';
import {defaultModel} from '../src/model-client.mjs';
import {validatePlan} from '../src/plan-validation.mjs';
import {resolve, dirname} from 'node:path';

const args = process.argv.slice(2);
if (args.length && (args.length !== 2 || args[0] !== '--output' || !args[1] || args[1].startsWith('--'))) {
  throw new Error('Usage: node scripts/evaluate-agent.mjs [--output report.json]');
}
const output = args.length ? resolve(args[1]) : new URL('../reports/evidence/week-16-evaluation.json', import.meta.url);

const baseUrl = process.env.OLLAMA_URL || 'http://127.0.0.1:11434';
const response = await fetch(new URL('/api/version', baseUrl), {signal: AbortSignal.timeout(5_000)});
if (!response.ok) throw new Error('A running Ollama server is required.');
const repetitions = Number(process.env.EVALUATION_REPETITIONS || 1);
if (!Number.isInteger(repetitions) || repetitions < 1 || repetitions > 3) throw new Error('EVALUATION_REPETITIONS must be 1-3.');
const cases = JSON.parse(await readFile(new URL('../data/evaluation-cases.json', import.meta.url), 'utf8'));
const report = {
  checked_at: new Date().toISOString(), node_version: process.version, platform: process.platform,
  model: process.env.LLM_MODEL || defaultModel, ollama_version: (await response.json()).version,
  repetitions, results: [],
};
for (let repetition = 1; repetition <= repetitions; repetition++) {
  for (const item of cases) {
    const started = performance.now();
    const trace = [];
    let result;
    try {
      const dataFile = new URL(`../data/${item.file || 'week-16.json'}`, import.meta.url);
      result = await runStudyAgent(item.request, {
        schedule: item.schedule ?? false, tools: createStudyTools({dataFile}),
        onEvent: event => trace.push(event),
      });
      if (result.status !== (item.outcome || 'completed')) throw new Error(`Unexpected application outcome: ${result.status}.`);
      const calls = trace.filter(event => event.type === 'tool_result');
      const names = [...new Set(calls.map(event => event.name))].sort();
      if (JSON.stringify(names) !== JSON.stringify([...item.tools].sort())) throw new Error(`Unexpected tools: ${names.join(', ') || '(none)'}.`);
      for (const call of calls) {
        if (item.range && (call.arguments.start_date !== item.range[0] || call.arguments.end_date !== item.range[1])) throw new Error('Tool dates do not match the requested range.');
        if (!item.error && !call.result.ok) throw new Error('An unexpected tool failure occurred.');
      }
      if (!result.answer.trim()) throw new Error('No displayable answer.');
      for (const number of item.answer_numbers || []) {
        if (!new RegExp(`\\b${number}\\b`).test(result.model_answer)) throw new Error(`Model answer omitted expected number ${number}.`);
      }
      if (item.assignment_count !== undefined && !calls.some(call => call.result.data?.assignments?.length === item.assignment_count && call.result.data.complete)) throw new Error('Unexpected assignment count or coverage.');
      if (item.scheduled !== undefined) {
        if (!result.plan || result.plan.totals.scheduled_minutes !== item.scheduled || result.plan.totals.remaining_minutes !== item.remaining) throw new Error('Unexpected schedule totals.');
        const fixture = JSON.parse(await readFile(dataFile, 'utf8'));
        if (JSON.stringify(result.plan_data) !== JSON.stringify(fixture)) throw new Error('Planning data differs from the source fixture.');
        validatePlan({sessions: result.plan.sessions}, fixture);
      } else if (result.plan) throw new Error('An unexpected schedule was accepted.');
      if (item.unknown_dates && JSON.stringify(result.plan?.unknown_dates) !== JSON.stringify(item.unknown_dates)) throw new Error('Unknown availability changed.');
      if (item.error && result.schedule_error?.code !== item.error && !result.errors?.some(error => error.code === item.error)) throw new Error('Expected error code was not exposed.');
      report.results.push({...result, id: item.id, name: item.name, repetition, request: item.request, outcome: result.status, status: 'passed', duration_ms: Math.round(performance.now() - started)});
      console.log(`PASS ${item.id} ${item.name} (run ${repetition})`);
    } catch (error) {
      report.results.push({...result, id: item.id, name: item.name, repetition, request: item.request, outcome: result?.status || 'exception', status: 'failed', error: error.message, trace, duration_ms: Math.round(performance.now() - started)});
      console.error(`FAIL ${item.id}: ${error.message}`);
      process.exitCode = 1;
    }
  }
}
const latencies = report.results.map(item => item.duration_ms).sort((a, b) => a - b);
report.summary = {
  total: report.results.length, passed: report.results.filter(item => item.status === 'passed').length,
  failed: report.results.filter(item => item.status === 'failed').length,
  median_duration_ms: latencies[Math.floor(latencies.length / 2)],
  max_duration_ms: Math.max(...latencies),
};
await mkdir(typeof output === 'string' ? dirname(output) : new URL('./', output), {recursive: true});
await writeFile(output, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report.summary));
