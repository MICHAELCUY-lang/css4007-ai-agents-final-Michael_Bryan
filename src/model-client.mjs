export const defaultModel = 'qwen3:0.6b';

function modelError(code, message, cause) {
  return Object.assign(new Error(message, cause ? {cause} : undefined), {code});
}

export function validateChatReply(reply) {
  if (typeof reply?.text !== 'string' || !Array.isArray(reply.toolCalls)) {
    throw modelError('MALFORMED_MODEL_REPLY', 'The model returned a malformed agent response.');
  }
  for (const call of reply.toolCalls) {
    if (typeof call?.name !== 'string' || !call.name.trim()
        || !call.arguments || typeof call.arguments !== 'object' || Array.isArray(call.arguments)) {
      throw modelError('MALFORMED_MODEL_REPLY', 'The model returned a malformed tool call.');
    }
  }
  return reply;
}

export function createModelClient({
  baseUrl = process.env.OLLAMA_URL || 'http://127.0.0.1:11434',
  model = process.env.LLM_MODEL || defaultModel,
  timeoutMs = 120_000,
} = {}) {
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 600_000) {
    throw new Error('Model timeout must be an integer from 1 to 600,000 milliseconds.');
  }
  return async function complete(messages, tools = [], {format, temperature} = {}) {
    let response;
    let body;
    const signal = AbortSignal.timeout(timeoutMs);
    try {
      response = await fetch(new URL('/api/chat', baseUrl), {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          model, messages, tools, stream: false, think: false,
          ...(format ? {format} : {}),
          ...(temperature === undefined ? {} : {options: {temperature}}),
        }),
        signal,
      });
      if (response.ok) body = await response.text();
    } catch (error) {
      if (signal.reason?.name === 'TimeoutError' || error.name === 'TimeoutError') {
        throw modelError('MODEL_TIMEOUT', 'Ollama took too long to answer. Try a shorter request or a smaller model.', error);
      }
      throw modelError('MODEL_CONNECTION_FAILED', 'Could not reach Ollama or its connection was interrupted. Check that it is running and OLLAMA_URL is correct.', error);
    }
    if (!response.ok) {
      const hint = response.status === 404 ? ' Check the model name and run ollama pull for that model.' : '';
      throw modelError('MODEL_HTTP_ERROR', `Ollama returned HTTP ${response.status}.${hint}`);
    }

    let payload;
    try {
      payload = JSON.parse(body);
    } catch (error) {
      throw modelError('INVALID_MODEL_JSON', 'Ollama returned invalid JSON.', error);
    }
    const message = payload?.message;
    const calls = message?.tool_calls ?? [];
    if (payload?.done !== true || typeof message?.content !== 'string' || !Array.isArray(calls)) {
      throw modelError('MALFORMED_MODEL_REPLY', 'Ollama returned an incomplete or malformed chat response.');
    }
    if (payload.done_reason === 'length') {
      throw modelError('MODEL_OUTPUT_TRUNCATED', 'Ollama returned a truncated generation. No answer was accepted.');
    }
    const toolCalls = calls.map(item => {
      const call = item?.function;
      if (typeof call?.name !== 'string' || !call.name.trim()
          || !call.arguments || typeof call.arguments !== 'object' || Array.isArray(call.arguments)) {
        throw modelError('MALFORMED_MODEL_REPLY', 'Ollama returned a malformed tool call.');
      }
      return {name: call.name, arguments: call.arguments};
    });
    return validateChatReply({text: message.content.trim(), toolCalls});
  };
}

export const complete = createModelClient();
