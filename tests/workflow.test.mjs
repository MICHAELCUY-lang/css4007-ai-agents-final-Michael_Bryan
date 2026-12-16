import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {readFile, mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import test from 'node:test';
import {runStudyAgent} from '../src/study-agent.mjs';
import {createStudyTools} from '../src/study-tools.mjs';

const run = promisify(execFile);
const root = new URL('../', import.meta.url);
const data = JSON.parse(await readFile(new URL('../data/week-14.json', import.meta.url), 'utf8'));
const limited = JSON.parse(await readFile(new URL('../data/week-14-limited.json', import.meta.url), 'utf8'));
const range = {start_date: '2026-12-01', end_date: '2026-12-03'};
const scheduleRequest = 'Build a schedule from 2026-12-01 to 2026-12-03.';
const order = data.assignments.map(item => item.id);
const call = (name, arguments_ = range) => ({name, arguments: arguments_});
const reply = (text = '', toolCalls = []) => ({text, toolCalls});
const toolCalls = [call('list_assignments'), call('get_study_capacity')];
const toolsFor = input => createStudyTools({loadData: async () => structuredClone(input)});

function scheduleChat(calls = toolCalls, finalText = 'The lookups are complete.') {
  let turns = 0;
  return async (messages, definitions, options) => {
    if (options?.format) {
      const actualData = JSON.parse(messages[1].content);
      assert.deepEqual(actualData.assignments.map(item => item.id), order);
      return reply(JSON.stringify({assignment_order: order}));
    }
    return turns++ ? reply(finalText) : reply('', calls);
  };
}

test('agent builds a validated schedule using only matching tool results', async () => {
  const result = await runStudyAgent('Plan the assignments from 2026-12-01 to 2026-12-03.', {
    schedule: true, tools: toolsFor(data), chat: scheduleChat(),
  });
  assert.equal(result.status, 'completed');
  assert.equal(result.plan.totals.scheduled_minutes, 240);
  assert.equal(result.plan.totals.remaining_minutes, 0);
  assert.deepEqual(result.plan_data, data);
  assert.equal(result.model_calls, 3);
  assert.equal(result.tool_calls, 2);
  assert.match(result.answer, /Scheduled: 240\/240/);
  assert.equal(result.trace.at(-1).type, 'agent_complete');
  assert.equal(result.trace.filter(event => event.type === 'priority_response').length, 1);
});

test('limited capacity produces an honest partial allocation with unknown dates', async () => {
  const result = await runStudyAgent(scheduleRequest, {schedule: true, tools: toolsFor(limited), chat: scheduleChat()});
  assert.equal(result.status, 'completed');
  assert.equal(result.plan.totals.scheduled_minutes, 30);
  assert.equal(result.plan.totals.remaining_minutes, 210);
  assert.deepEqual(result.plan.unknown_dates, ['2026-12-03']);
  assert.ok(result.plan.sessions.every(session => session.date === '2026-12-01'));
});

test('schedule mode cannot bypass a missing tool by reading the input directly', async () => {
  let calls = 0;
  const result = await runStudyAgent(scheduleRequest, {
    schedule: true, tools: toolsFor(data),
    chat: async () => calls++ ? reply('All done!') : reply('', [call('list_assignments')]),
  });
  assert.equal(calls, 2);
  assert.equal(result.status, 'blocked');
  assert.equal(result.schedule_error.code, 'MISSING_MATCHING_TOOL_DATA');
  assert.equal(result.plan, undefined);
  assert.doesNotMatch(result.answer, /All done/);
});

test('a model call outside the requested range cannot be used in a schedule', async () => {
  const result = await runStudyAgent(scheduleRequest, {
    schedule: true, tools: toolsFor(data),
    chat: scheduleChat([call('list_assignments'), call('get_study_capacity', {...range, start_date: '2026-12-02'})]),
  });
  assert.equal(result.status, 'failed');
  assert.equal(result.errors[0].code, 'DATE_RANGE_MISMATCH');
  assert.equal(result.plan, undefined);
});

test('unknown assignment coverage blocks a claim that all workload was scheduled', async () => {
  const outside = {start_date: '2026-12-04', end_date: '2026-12-05'};
  const result = await runStudyAgent('Build a schedule from 2026-12-04 to 2026-12-05.', {
    schedule: true, tools: toolsFor(data),
    chat: scheduleChat([call('list_assignments', outside), call('get_study_capacity', outside)]),
  });
  assert.equal(result.status, 'blocked');
  assert.equal(result.schedule_error.code, 'INCOMPLETE_ASSIGNMENT_COVERAGE');
});

test('a corrected invalid call is retained in the trace and does not block a recovered plan', async () => {
  let turns = 0;
  const result = await runStudyAgent(scheduleRequest, {
    schedule: true, tools: toolsFor(data),
    chat: async (messages, definitions, options) => {
      if (options?.format) return reply(JSON.stringify({assignment_order: order}));
      turns++;
      if (turns === 1) return reply('', [call('get_study_capacity', {...range, end_date: '2026-02-30'})]);
      if (turns === 2) {
        assert.equal(JSON.parse(messages.at(-1).content).error.code, 'INVALID_ARGUMENTS');
        return reply('', toolCalls);
      }
      return reply('The corrected lookups are complete.');
    },
  });
  assert.equal(result.status, 'completed');
  assert.equal(result.plan.totals.scheduled_minutes, 240);
  assert.equal(result.trace.filter(event => event.type === 'tool_result' && !event.result.ok).length, 1);
});

test('unresolved data failures override a model claim of success', async () => {
  let turns = 0;
  const result = await runStudyAgent('Check my tasks.', {
    tools: createStudyTools({loadData: async () => { throw new Error('Missing file'); }}),
    chat: async () => turns++ ? reply('All tasks were retrieved: 999 minutes.') : reply('', [call('list_assignments')]),
  });
  assert.equal(result.status, 'failed');
  assert.equal(result.errors[0].code, 'DATA_UNAVAILABLE');
  assert.doesNotMatch(result.answer, /999/);
  assert.match(result.model_answer, /999/);
  assert.ok(result.answer.includes(String.fromCharCode(10)));
});

test('unexpected tool exceptions become structured failures returned to the model', async () => {
  let turns = 0;
  const result = await runStudyAgent('Check my tasks.', {
    tools: {definitions: [], execute: async () => { throw new Error('private/internal/path'); }},
    chat: async messages => {
      if (!turns++) return reply('', [call('list_assignments')]);
      const result = JSON.parse(messages.at(-1).content);
      assert.equal(result.error.code, 'TOOL_EXECUTION_FAILED');
      assert.doesNotMatch(result.error.message, /private\/internal/);
      return reply('The tool failed.');
    },
  });
  assert.equal(result.status, 'failed');
});

test('invalid model priorities never produce an accepted schedule', async () => {
  const events = [];
  let turns = 0;
  await assert.rejects(runStudyAgent(scheduleRequest, {
    schedule: true, tools: toolsFor(data), onEvent: event => events.push(event),
    chat: async (messages, definitions, options) => {
      if (options?.format) return reply(JSON.stringify({assignment_order: ['invented']}));
      return turns++ ? reply('Ready.') : reply('', toolCalls);
    },
  }), /unknown assignment ID/);
  assert.equal(events.at(-1).type, 'agent_error');
  assert.ok(!events.some(event => event.type === 'schedule_complete' || event.type === 'agent_complete'));
});

test('schedule mode does not require an unused free-text acknowledgement', async () => {
  const result = await runStudyAgent(scheduleRequest, {schedule: true, tools: toolsFor(data), chat: scheduleChat(toolCalls, '')});
  assert.equal(result.status, 'completed');
  assert.equal(result.plan.totals.scheduled_minutes, 240);
});

test('CLI schedule mode completes the native-tool and structured-priority HTTP workflow', async t => {
  const requests = [];
  const responses = [
    {content: '', tool_calls: toolCalls.map(item => ({function: {name: item.name, arguments: item.arguments}}))},
    {content: 'Lookups complete.'},
    {content: JSON.stringify({assignment_order: order})},
  ];
  const server = createServer(async (request, response) => {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    requests.push(JSON.parse(Buffer.concat(chunks).toString()));
    response.writeHead(200, {'Content-Type': 'application/json'});
    response.end(JSON.stringify({done: true, message: responses[requests.length - 1]}));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  const directory = await mkdtemp(join(tmpdir(), 'study-workflow-'));
  const result = await run(process.execPath, ['src/cli.mjs', '--agent', scheduleRequest, '--schedule', '--data', 'data/week-14.json', '--json', '--trace', join(directory, 'trace.jsonl')], {
    cwd: root, env: {...process.env, OLLAMA_URL: `http://127.0.0.1:${server.address().port}`, LLM_MODEL: 'test-model'},
  });
  const output = JSON.parse(result.stdout);
  assert.equal(output.status, 'completed');
  assert.equal(output.plan.totals.scheduled_minutes, 240);
  assert.equal(requests.length, 3);
  assert.deepEqual(JSON.parse(requests[2].messages[1].content), data);
});

test('CLI reports a blocked workflow with a nonzero exit and a completed trace', async t => {
  const server = createServer((request, response) => {
    request.resume();
    response.writeHead(200, {'Content-Type': 'application/json'});
    response.end(JSON.stringify({done: true, message: {content: 'I can make a schedule.'}}));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  const directory = await mkdtemp(join(tmpdir(), 'study-blocked-'));
  const traceFile = join(directory, 'trace.jsonl');
  await assert.rejects(run(process.execPath, ['src/cli.mjs', '--agent', scheduleRequest, '--schedule', '--json', '--trace', traceFile], {
    cwd: root, env: {...process.env, OLLAMA_URL: `http://127.0.0.1:${server.address().port}`, LLM_MODEL: 'test-model'},
  }), error => {
    assert.equal(error.code, 1);
    const output = JSON.parse(error.stdout);
    assert.equal(output.status, 'blocked');
    assert.equal(output.plan, undefined);
    return true;
  });
  const events = (await readFile(traceFile, 'utf8')).trim().split('\n').map(line => JSON.parse(line));
  assert.equal(events.at(-1).status, 'blocked');
});
