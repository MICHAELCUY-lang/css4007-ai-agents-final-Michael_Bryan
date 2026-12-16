import {datesInRange, validateStudyData} from './plan-validation.mjs';
import {latestToolResults} from './tool-state.mjs';

export function requestedScheduleRange(request) {
  const dates = [...new Set(request.match(/\b\d{4}-\d{2}-\d{2}\b/g) ?? [])];
  if (!dates.length || dates.length > 2) {
    return {error: {code: 'SCHEDULE_DATES_REQUIRED', message: 'Please specify one planning range using YYYY-MM-DD start and end dates.'}};
  }
  const start_date = dates[0], end_date = dates[1] ?? dates[0];
  try {
    datesInRange(start_date, end_date);
  } catch (error) {
    return {error: {code: 'INVALID_SCHEDULE_DATES', message: error.message}};
  }
  return {range: {start_date, end_date}};
}

export function scheduleDataFromTools(trace) {
  const ranges = new Map();
  for (const event of latestToolResults(trace)) {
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
