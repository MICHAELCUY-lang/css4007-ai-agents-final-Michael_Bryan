export function lookupKey(name, args = {}) {
  const sorted = Object.keys(args).sort().map(key => [key, args[key]]);
  return JSON.stringify([name, sorted]);
}

export function latestToolResults(trace) {
  const latest = new Map();
  for (const event of trace) {
    if (event.type === 'tool_result') latest.set(lookupKey(event.name, event.arguments), event);
  }
  return [...latest.values()];
}

export function unresolvedFailures(trace) {
  const pending = new Map();
  for (const event of trace) {
    if (event.type !== 'tool_result') continue;
    const key = lookupKey(event.name, event.arguments);
    if (!event.result.ok) {
      pending.set(key, event);
    } else {
      pending.delete(key);
      for (const [failedKey, failed] of pending) {
        if (failed.name === event.name && ['INVALID_ARGUMENTS', 'DATE_RANGE_MISMATCH'].includes(failed.result.error.code)) {
          pending.delete(failedKey);
        }
      }
    }
  }
  return [...pending.values()];
}
