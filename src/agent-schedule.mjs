import {validateStudyData} from './plan-validation.mjs';

export function scheduleDataFromTools(trace) {
  const ranges = new Map();
  for (const event of trace) {
    if (event.type !== 'tool_result' || !event.result.ok
        || !['list_assignments', 'get_study_capacity'].includes(event.name)) continue;
    const data = event.result.data;
    const key = JSON.stringify([data.start_date, data.end_date]);
    const pair = ranges.get(key) ?? {};
    pair[event.name] = data;
    ranges.set(key, pair);
  }
  const pairs = [...ranges.values()].filter(pair => pair.list_assignments && pair.get_study_capacity);
  if (pairs.length !== 1) {
    return {error: {
      code: 'MISSING_MATCHING_TOOL_DATA',
      message: 'Cannot create a schedule: retrieve assignments and study capacity for one matching date range.',
    }};
  }
  const assignments = pairs[0].list_assignments;
  if (!assignments.complete) {
    return {error: {
      code: 'INCOMPLETE_ASSIGNMENT_COVERAGE',
      message: 'Cannot create a complete workload schedule: assignment coverage is unknown for part of this range.',
    }};
  }
  const data = {
    start_date: assignments.start_date, end_date: assignments.end_date,
    assignments: structuredClone(assignments.assignments),
    availability: structuredClone(pairs[0].get_study_capacity.days),
  };
  validateStudyData(data);
  return {data};
}
