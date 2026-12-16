# Reliability changes completed December 17, 2026

These changes complete the planned Week 15 reliability milestone during Week 16. No work is claimed for the missed December 7-13 reporting window.

| Observed defect | Corrected behavior | Regression evidence |
| --- | --- | --- |
| A delayed response body was called invalid JSON | One timeout covers headers and body; the error is `MODEL_TIMEOUT` | Slow-body HTTP test |
| A complete JSON envelope could contain truncated generation text | `done_reason: length` is rejected with `MODEL_OUTPUT_TRUNCATED` | Truncated-envelope HTTP test |
| Success for range B hid a failed lookup for range A | Failures are tracked by tool and canonical arguments | Different-range and corrected-call tests |
| An older successful lookup could survive a later failure | Scheduling uses the latest outcome for each lookup | Stale-success test |
| A malformed batch could reach conversation handling unchecked | The entire normalized call batch is validated before execution | Malformed-batch test |
| A tool could return success without valid data | Records, totals, dates, and coverage are checked; failures return `INVALID_TOOL_RESULT` | Malformed-result and inconsistent-total tests |
| A schedule request without dates triggered model-invented lookups | Missing or ambiguous ISO dates block the request before model/tool access | Evaluation E11 and date-gate tests |

The first targeted run reproduced six defects out of seven tests; the same-range retry test already passed. The complete current suite includes 13 reliability tests plus the previous application and starter coverage.

## Recovery rules

A successful result clears a previous failure for the same tool and arguments. Argument-validation failures and date-range mismatches can be resolved by a corrected call to the same tool. A data failure on another valid range remains unresolved. The original events remain visible in the trace.

The agent validates every reported successful tool result before returning it to the model. Assignment estimates must sum to the reported workload; capacity records must sum to available minutes. Returned dates must match the call, coverage flags must agree with unknown dates, and daily records must satisfy the study-data schema.

Model connection failures, timeouts, HTTP failures, invalid JSON, malformed replies, and truncated output have stable error codes in `agent_error` events. No automatic provider retry hides repeated failures; the existing five-round/eight-tool-call limits still bound the selection workflow.

## Scope and limits

Only two registered read-only tools can execute. The model selects them through native tool calls. No model-supplied command or arbitrary code is executed. Default traces are private and omit raw user requests and model reasoning; exported evaluation evidence contains synthetic data.

Dates are explicit calendar days. Schedule mode accepts a single ISO day or one chronological ISO start/end range of at most 31 days. It cannot interpret relative dates or multiple separate planning windows. This validation restricts scheduling dates; it does not replace the model's choice of tool.

The application validates schedule arithmetic, not all free-text claims. Qwen3 0.6B can still paraphrase task names, invent details in its raw narrative, or choose the wrong tools on unseen prompts. The displayed timetable comes from validated allocation, and ordinary agent output includes exact tool records. These are Level C reliability measures; no Level A certification or autonomous-action capability is claimed.
