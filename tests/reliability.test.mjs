import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {createModelClient} from '../src/model-client.mjs';
import {runStudyAgent} from '../src/study-agent.mjs';
import {createStudyTools} from '../src/study-tools.mjs';
import {scheduleDataFromTools} from '../src/agent-schedule.mjs';

const fixture = JSON.parse(await readFile(new URL('../data/week-14.json', import.meta.url), 'utf8'));
const first = {start_date: '2026-12-01', end_date: '2026-12-02'};
const second = {start_date: '2026-12-02', end_date: '2026-12-03'};
const call = (name, args = first) => ({name, arguments: args});
const reply = (text, toolCalls = []) => ({text, toolCalls});
const unavailable = {ok: false, error: {code: 'DATA_UNAVAILABLE', message: 'Data unavailable.'}};

async function httpChat(t, handle) {
  const server = createServer(handle);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => {
    server.closeAllConnections();
    return new Promise(resolve => server.close(resolve));
  });
  return `http://127.0.0.1:${server.address().port}`;
}

test('a timeout during response body reading is reported as a model timeout', async t => {
  const baseUrl = await httpChat(t, (request, response) => {
    request.resume();
    response.writeHead(200, {'Content-Type': 'application/json'});
    response.flushHeaders();
    response.write('{"done":true,"message":');
  });
  const chat = createModelClient({baseUrl, timeoutMs: 100});
  await assert.rejects(chat([]), error => error.code === 'MODEL_TIMEOUT' && /too long/.test(error.message));
});

test('truncated model generations are rejected even when the JSON envelope is complete', async t => {
  const baseUrl = await httpChat(t, (request, response) => {
    request.resume();
    response.end(JSON.stringify({done: true, done_reason: 'length', message: {content: 'The tasks are'}}));
  });
  await assert.rejects(createModelClient({baseUrl})([]), /truncated/);
});

test('success for a different range cannot erase an unresolved lookup failure', async () => {
  let turn = 0;
  const result = await runStudyAgent('Compare the two ranges.', {
    tools: {definitions: [], execute: async (name, args) => args.start_date === first.start_date
      ? unavailable : {ok: true, data: {...second, days: [], available_minutes: 0, complete: false, unknown_dates: ['2026-12-02', '2026-12-03']}}},
    chat: async () => {
      if (!turn++) return reply('', [call('get_study_capacity'), call('get_study_capacity', second)]);
      return reply('Both ranges were checked successfully.');
    },
  });
  assert.equal(result.status, 'failed');
  assert.equal(result.errors[0].code, 'DATA_UNAVAILABLE');
  assert.doesNotMatch(result.answer, /Both ranges were checked/);
});

test('a successful retry of the same range resolves that range failure', async () => {
  let turn = 0, execution = 0;
  const tools = createStudyTools({loadData: async () => structuredClone(fixture)});
  const result = await runStudyAgent('Look up my time.', {
    tools: {definitions: tools.definitions, execute: async (name, args) => execution++ ? tools.execute(name, args) : unavailable},
    chat: async () => ++turn <= 2 ? reply('', [call('get_study_capacity')]) : reply('180 minutes are available.'),
  });
  assert.equal(result.status, 'completed');
  assert.equal(result.trace.filter(event => event.type === 'tool_result').length, 2);
});

test('scheduling never resurrects an older successful result after the same lookup fails', async () => {
  const tools = createStudyTools({loadData: async () => structuredClone(fixture)});
  const trace = [];
  for (const name of ['list_assignments', 'get_study_capacity']) {
    trace.push({type: 'tool_result', name, arguments: first, result: await tools.execute(name, first)});
  }
  trace.push({type: 'tool_result', name: 'get_study_capacity', arguments: first, result: unavailable});
  assert.equal(scheduleDataFromTools(trace).error.code, 'MISSING_MATCHING_TOOL_DATA');
});

test('malformed model-selected call batches never partially execute', async () => {
  const events = [];
  await assert.rejects(runStudyAgent('Look up tasks.', {
    tools: {definitions: [], execute: () => assert.fail('Malformed batch reached execution')},
    onEvent: event => events.push(event),
    chat: async () => reply('', [call('list_assignments'), null]),
  }), /malformed.*tool call/i);
  assert.ok(!events.some(event => event.type === 'tool_result'));
  assert.equal(events.at(-1).type, 'agent_error');
});

test('malformed tool results are turned into failures instead of trusted as success', async () => {
  let turn = 0;
  const result = await runStudyAgent('Look up my tasks.', {
    tools: {definitions: [], execute: async () => ({ok: true})},
    chat: async messages => {
      if (!turn++) return reply('', [call('list_assignments')]);
      assert.equal(JSON.parse(messages.at(-1).content).error.code, 'INVALID_TOOL_RESULT');
      return reply('The lookup failed.');
    },
  });
  assert.equal(result.status, 'failed');
});

test('tool totals, coverage, and returned ranges must agree with their underlying records', async () => {
  const tools = createStudyTools({loadData: async () => structuredClone(fixture)});
  const valid = await tools.execute('get_study_capacity', first);
  const invalid = [
    {...valid, data: {...valid.data, available_minutes: 999}},
    {...valid, data: {...valid.data, unknown_dates: ['2026-12-02'], complete: false}},
    {...valid, data: {...valid.data, start_date: '2026-12-02'}},
  ];
  for (const bad of invalid) {
    let turn = 0;
    const result = await runStudyAgent('Check the available time.', {
      tools: {definitions: [], execute: async () => bad},
      chat: async () => turn++ ? reply('There are 999 minutes.') : reply('', [call('get_study_capacity')]),
    });
    assert.equal(result.errors[0].code, 'INVALID_TOOL_RESULT');
    assert.doesNotMatch(result.answer, /999/);
  }
});

test('invalid-argument correction cannot clear a data failure for another date range', async () => {
  let turn = 0, execution = 0;
  const tools = createStudyTools({loadData: async () => structuredClone(fixture)});
  const result = await runStudyAgent('Check the requested ranges.', {
    tools: {
      definitions: tools.definitions,
      execute: async (name, args) => ++execution === 1 ? unavailable : tools.execute(name, args),
    },
    chat: async () => {
      turn++;
      if (turn === 1) return reply('', [call('get_study_capacity')]);
      if (turn === 2) return reply('', [call('get_study_capacity', {...second, end_date: 'invalid'})]);
      if (turn === 3) return reply('', [call('get_study_capacity', second)]);
      return reply('Everything succeeded.');
    },
  });
  assert.equal(result.status, 'failed');
  assert.deepEqual(result.errors.map(error => error.code), ['DATA_UNAVAILABLE']);
});

test('HTTP model failures expose a stable classification without trusting an error body', async t => {
  const baseUrl = await httpChat(t, (request, response) => {
    request.resume();
    response.writeHead(503);
    response.end('private server error');
  });
  await assert.rejects(createModelClient({baseUrl})([]), error => error.code === 'MODEL_HTTP_ERROR'
    && /503/.test(error.message) && !error.message.includes('private'));
});

test('repeated data failures stop without accepting a plan or inventing a lookup result', async () => {
  const events = [];
  await assert.rejects(runStudyAgent('Make a schedule from 2026-12-01 to 2026-12-02.', {
    schedule: true, maxRounds: 2,
    tools: createStudyTools({loadData: async () => { throw new Error('Missing'); }}),
    onEvent: event => events.push(event),
    chat: async () => reply('', [call('list_assignments')]),
  }), /limit of 2 model rounds/);
  assert.equal(events.filter(event => event.type === 'tool_result' && !event.result.ok).length, 2);
  assert.ok(!events.some(event => event.type === 'schedule_start' || event.type === 'agent_complete'));
});

test('missing, ambiguous, or invalid schedule dates are blocked before model or data access', async () => {
  for (const request of [
    'Make a schedule.',
    'Make a schedule for 2026-12-01, 2026-12-04 and 2026-12-08.',
    'Make a schedule from 2026-02-30 to 2026-03-01.',
    'Make a schedule from 2026-12-20 to 2026-12-17.',
  ]) {
    const result = await runStudyAgent(request, {
      schedule: true, chat: () => assert.fail('Invalid dates reached the model'),
      tools: {definitions: [], execute: () => assert.fail('Invalid dates read task data')},
    });
    assert.equal(result.status, 'blocked');
    assert.equal(result.model_calls, 0);
    assert.equal(result.tool_calls, 0);
    assert.equal(result.plan, undefined);
  }
});

test('model-invented scheduling dates are rejected before the tools execute', async () => {
  let turn = 0;
  const result = await runStudyAgent('Make a schedule from 2026-12-01 to 2026-12-02.', {
    schedule: true,
    tools: {definitions: [], execute: () => assert.fail('Invented dates reached task data')},
    chat: async () => turn++ ? reply('I made a schedule.')
      : reply('', [call('list_assignments', second), call('get_study_capacity', second)]),
  });
  assert.equal(result.status, 'failed');
  assert.equal(result.errors[0].code, 'DATE_RANGE_MISMATCH');
  assert.equal(result.plan, undefined);
});
