# Semester Week 14 Progress Report

## Completed Work

Completed the Week 14 Level C workflow update on December 1, 2026, within the November 30-December 6 reporting window. Connected model-selected assignment/capacity lookups to validated scheduling through `--agent --schedule`. Added completion gates, explicit tool-failure outcomes, current synthetic examples, an end-to-end demonstration, and automated/live evidence.

## Important Commits

- [`a37ec22bd51b1f59db0bcca8a9efd76ac9b6288f`](https://github.com/MICHAELCUY-lang/css4007-ai-agents-final-Michael_Bryan/commit/a37ec22bd51b1f59db0bcca8a9efd76ac9b6288f): Complete agent scheduling from matching tool results, handle unresolved and unexpected tool failures, add 12 workflow tests, and record the real-model demonstrations.

## Current Functionality

The model selects registered tools, receives their actual results, and finishes tool selection. Schedule mode requires one successful assignment/capacity pair with matching dates and known assignment coverage. The model then ranks the retrieved IDs, and application code allocates and validates sessions. No missing call is replaced by a hidden file read.

The result exposes `completed`, `failed`, or `blocked` status. Unresolved failures replace unsupported success claims in the displayed answer; raw model text remains separately available in JSON. Corrected calls can recover, while their earlier errors remain in the trace. Failed or blocked CLI workflows exit with code 1. Existing direct answers, no-tool requests, and file-based `--plan` remain available.

## Problems Encountered

The previous agent loop could return tool errors to the model without an application-level gate preventing a claimed successful lookup. Agent answers and validated schedules were separate paths. Different lookup ranges or unknown assignment coverage cannot safely support a complete-workload schedule. A missing availability day must remain distinct from a known zero-minute day.

## Solutions

Added matching-result and coverage checks, structured handling of unexpected tool exceptions, and explicit final statuses. Only the latest result for each selected tool determines whether an earlier failure recovered. Model/API or invalid-priority errors stop the run without accepting a schedule. Traces now include schedule start/completion, priority-response metadata, and final status. `model_calls` includes the optional priority request as well as the native selection conversation.

All 69 automated tests passed: 59 application tests and 10 inherited starter tests. The 12 new tests cover matching data, partial capacity, missing calls, different ranges, unknown assignment coverage, corrected arguments, false success claims, unexpected exceptions, invalid priorities, blank acknowledgements, the full CLI/HTTP workflow, and failure exit status. See [test output](evidence/week-14-tests.txt).

All six real-model scenarios passed using `qwen3:0.6b` with Ollama 0.40.17: normal scheduling in English and Indonesian, limited/unknown availability, blocked assignment coverage, a failed missing-file lookup, and general advice without tools. The normal runs scheduled 240/240 minutes with two tool calls and three model requests. The limited run scheduled 30 minutes and reported 210 remaining minutes, with December 3 unknown. Expected blocked/failed outcomes are passing tests, not successful schedules. See [live workflow evidence](evidence/week-14-live-workflow.json) and the [demo guide](../docs/agent-workflow.md).

## What I Learned

Tool execution and workflow completion are different decisions. Sending an error to the model does not guarantee that the final prose will acknowledge it, so the application must enforce completion status. A validated schedule needs a consistent pair of source results, and arithmetic/deadline checks belong outside free-text generation. Unknown availability can permit a partial plan, while unknown assignment coverage prevents a claim that all workload was considered.

## Next Week

During Week 15, expand reliability checks for malformed responses and repeated failures, evaluate answer precision on additional requests, and improve recovery where the new evidence identifies a need. Current limitations include model-dependent tool choices and free-text accuracy, daily budgets without time-of-day preferences or breaks, and plans limited to assignments retrieved for the requested due-date range. Codex assisted with implementation, tests, real-model checks, documentation, and this report.
