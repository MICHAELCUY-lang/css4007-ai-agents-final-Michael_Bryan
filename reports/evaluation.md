# Week 16 evaluation

Evaluation and improvements completed December 17, 2026 (UTC+05:00). The current result is **82/82 automated tests** and **12/12 fixed evaluation cases**. Eleven evaluation cases call the actual local model; E11 checks the application's missing-date gate with zero model calls. Expected failed/blocked application outcomes count as passing tests only when they match the case definition.

## Environment and method

- Node.js `v24.24.0` on Windows; no third-party npm packages.
- Local Ollama `0.40.17`, model `qwen3:0.6b`, temperature 0, thinking disabled.
- Synthetic assignments and availability for December 17-20, 2026.
- One recorded run per case. The model was already available locally.
- Definitions: [evaluation cases](../data/evaluation-cases.json). Raw final output: [JSON evidence](evidence/week-16-evaluation.json).
- Automated output: [82 test results](evidence/week-16-tests.txt), comprising 72 application tests and 10 inherited starter tests.

The checker verifies application outcomes, selected tool sets, requested dates, expected numeric facts in the model answer, source-fixture integrity, schedule constraints/totals, and explicit error codes. This is not a full semantic correctness metric for free-text answers.

## Test cases and results

| ID | Input or condition | Expected and observed result | Model calls | Result |
| --- | --- | --- | --- | --- |
| E01 | Assignment lookup for December 17-20 | Assignment tool; 3 tasks totaling 180 minutes | 2 | Pass |
| E02 | Capacity lookup for December 17-20 | Capacity tool; 240 known minutes | 2 | Pass |
| E03 | Compare workload with capacity | Both tools; distinct 180-minute workload and 240-minute capacity | 2 | Pass |
| E04 | English schedule request | Both tools and priorities; 180 scheduled, zero remaining | 3 | Pass |
| E05 | Indonesian schedule request | Both tools and priorities; 180 scheduled, zero remaining | 3 | Pass |
| E06 | Limited time and unknown days | 30 scheduled, 210 remaining; December 19-20 unknown | 3 | Pass |
| E07 | No tasks due on a covered day | Assignment tool returns a complete empty result | 2 | Pass |
| E08 | Dates outside assignment coverage | Blocked; `INCOMPLETE_ASSIGNMENT_COVERAGE`; no plan | 2 | Pass |
| E09 | Missing data file | Failed; `DATA_UNAVAILABLE`; no invented records or plan | 2 | Pass |
| E10 | General advice with unavailable task file | Direct answer without tools or file access | 1 | Pass |
| E11 | Schedule requested without dates | Blocked; `SCHEDULE_DATES_REQUIRED`; no model/tool access | 0 | Pass |
| E12 | Indonesian capacity query for December 18-19 | Capacity tool returns 90 known minutes | 2 | Pass |

Across all twelve cases, the recorded upper-middle duration was 670 ms and the maximum was 1,438 ms. These measurements include an application-only zero-duration case and reflect one warm local run; they are not a latency benchmark or service guarantee.

## Failure analysis and corrections

The [initial evaluation](evidence/week-16-evaluation-initial.json) passed 11/12 cases. E11 failed because the model selected a task lookup with invented dates instead of requesting missing dates. Schedule mode now validates one explicit ISO range before model access, and rejects returned lookup dates outside that range. The final run passed E11 without calling the model.

Targeted regression tests also reproduced six defects: response-body timeout misclassification, truncated output acceptance, cross-range failure masking, reuse of stale successful tool data, malformed call-batch handling, and trust of malformed success results. A same-range retry control already passed. These defects were fixed and expanded into 13 reliability tests.

Raw model prose remains imperfect. In E05/E06, the raw narrative may invent daily figures or call an unfinished workload complete. The displayed schedule is generated and checked by application code, and does not use that narrative as evidence of completion. The raw text remains marked separately as `model_answer` for inspection. Earlier raw failures are retained rather than rewritten as successes.

## Requirements and limitations

The project targets Level C: two meaningful registered tools, LLM selection, actual execution, results returned to the LLM, no-tool requests, validated arguments, failure handling, logs, and more than eight application tests. Schedule validation, bounded loops, and safe failure outcomes support reliability. The instructor determines the demonstrated level and development-consistency coefficient.

The data source is local JSON rather than a university service. Tool selection and free-text precision remain model-dependent on unseen requests. Plans cover tasks due inside the selected range; they do not include a complete overdue backlog, prerequisites, time-of-day constraints, or breaks. One ISO date or a single chronological ISO range of at most 31 days is required for agent scheduling.

No Level A research presentation or autonomous-action evaluation is claimed. The course's actual final demonstration and oral defense have not been performed by this evaluation.

## Reproduce

The final packaging verification on December 18 repeated the full suite (82/82) and the twelve-case matrix (12/12) using the same model and fixtures. See [final test output](evidence/final-tests.txt) and [final model results](evidence/final-evaluation.json). The final run recorded an upper-middle duration of 1,027 ms and maximum of 5,084 ms; startup/load conditions differ from the earlier warm run, so the timings are not a benchmark.

Start Ollama with the configured model, then run from the repository root:

```powershell
node --test
node scripts/evaluate-agent.mjs
```

The evaluation overwrites `reports/evidence/week-16-evaluation.json`. `EVALUATION_REPETITIONS` can be set to 1-3 for a separately recorded repeat run. Historical Week 12-14 evidence files remain available. Codex assisted with the implementation, regression testing, live evaluation, failure analysis, and documentation.
