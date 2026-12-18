# Final Report

## Fork URL and Final Commit Hash

Final source/report package prepared December 18, 2026, following the final automated and real-model verification.

- Fork: [MICHAELCUY-lang/css4007-ai-agents-final-Michael_Bryan](https://github.com/MICHAELCUY-lang/css4007-ai-agents-final-Michael_Bryan).
- Verified source, setup, and final evidence revision: [`010a52ffda0fc2be017b1a715acbfde469620539`](https://github.com/MICHAELCUY-lang/css4007-ai-agents-final-Michael_Bryan/commit/010a52ffda0fc2be017b1a715acbfde469620539).
- Final source/report snapshot: [`final-submission-2026-12-18`](https://github.com/MICHAELCUY-lang/css4007-ai-agents-final-Michael_Bryan/tree/final-submission-2026-12-18).

The release reference includes the completed final reports. Resolve the exact full commit with `git rev-parse final-submission-2026-12-18`; the delivered `FINAL_SUBMISSION-<short-hash>.txt` records it alongside the repository URL and archive SHA256. It is generated after committing so the commit hash does not refer to itself. The software/report delivery is complete; the student's course-portal submission and oral defense remain separate steps.

## Demonstrated Level and Functionality

The project targets Level C: a Study Planner Agent for university students managing coursework and limited study time. A real local LLM chooses `list_assignments`, `get_study_capacity`, both tools, or neither. The program executes actual read-only lookups, sends their results back to the model, and records observable execution events.

The optional scheduling workflow requires an explicit date range, matching successful tool data, and known assignment coverage. The model ranks retrieved tasks; the application allocates sessions and validates deadlines, workload estimates, and daily capacity. Unknown availability remains unused and unfinished work is reported. The instructor determines the demonstrated level and final grade.

## Setup and Execution

Use Node.js 22+ and Ollama with `qwen3:0.6b`. No third-party npm packages or API key are required. Portable binaries/model weights are excluded from Git; a fresh machine must install/pull them.

```powershell
ollama pull qwen3:0.6b
node --test
node scripts/final-check.mjs
node src/cli.mjs --agent "Buat jadwal belajar tugas saya dari 2026-12-17 sampai 2026-12-20 berdasarkan tugas dan waktu tersedia." --schedule --data data/week-16.json
node scripts/evaluate-agent.mjs --output reports/evidence/final-evaluation.json
```

Run from the repository root. On the existing Windows checkout, `scripts/start-ollama.ps1` starts the portable server. Set `OLLAMA_URL` or `LLM_MODEL` via an optional `.env` and use `node --env-file=.env` for overrides. See [README](../README.md) and [demo guide](../docs/defense.md).

## Architecture and Decisions

The request passes through input/date validation, native LLM tool selection, tool-name/argument checks, actual local function execution, tool-result validation, and result messages back to the model. A final no-tool response ends the selection loop. Schedule mode then validates matching source data and uses a structured model priority list plus a deterministic allocator.

Earlier live experiments showed arithmetic/deadline errors when the model generated sessions itself. Separating priorities from allocation makes constraints enforceable. Failure state is keyed by tool and arguments so another range's success cannot mask a failure. Model timeouts cover body reading, and truncated or malformed replies are rejected. See [architecture](../docs/architecture.md), [workflow](../docs/agent-workflow.md), and [reliability decisions](../docs/reliability.md).

## Evaluation Results and Limitations

All 82 automated tests passed in the final verification: 72 application tests and 10 inherited starter tests. All twelve final evaluation cases passed; eleven invoked the real Qwen3 0.6B model and one checked missing-date blocking without model access. The earlier Week 16 initial run passed 11/12; its invented-date failure motivated the final date gate. A normal schedule completed 180/180 minutes with 240 available, and the constrained example scheduled 30 minutes while reporting 210 unfinished.

Final rerun evidence: [final model evaluation](evidence/final-evaluation.json) and [82-test output](evidence/final-tests.txt). Earlier Week 16 results remain available for comparison.

See [evaluation analysis](evaluation.md), [raw evaluation](evidence/week-16-evaluation.json), and [automated results](evidence/week-16-tests.txt). The small model still makes errors in raw free-text narratives and can choose incorrectly on unseen prompts. The displayed schedule is separately allocated and validated. Plans use daily budgets without times of day, breaks, prerequisites, or a complete overdue backlog. Data is synthetic local JSON; this evaluation does not demonstrate a university-system integration.

## Tool Selection Evidence (C/A)

The committed [Week 13 traces](evidence/week-13-live-tools.json), [Week 14 workflow](evidence/week-14-live-workflow.json), and [Week 16 evaluation](evidence/week-16-evaluation.json) show native selected calls, real returned records/errors, no-tool answers, and subsequent model outputs.

The current matrix separately verifies assignment lookup, capacity lookup, both tools with distinct totals, English/Indonesian schedule requests, unknown data, missing files, and direct advice. Tool order is chosen by the model and is not hard-coded. The [tool guide](../docs/tool-integration.md) documents function schemas and validation.

## State, Multi-step Trace, and Guardrails (A)

Not applicable: Level C is selected. A five-round/eight-call budget, explicit completion statuses, read-only registration, validation, and failure traces support reliability, but this report does not claim Level A autonomous planning or its guardrail assessment.

## Research Paper and Presentation (A)

Not required for the selected Level C. The earlier [paper selection](paper-selection.md) informed tool-use evaluation; no Level A research presentation has been performed or claimed.

## AI Assistance Disclosure

Codex assisted with the proposal, local-model adapter, CLI, tool registry/execution loop, schedule allocation/validation, reliability fixes, synthetic examples, regression tests, live evaluation, failure analysis, and documentation/reports. All recorded evaluations were executed against the implementation, and initial failures were retained. The student remains responsible for understanding and explaining the code, rehearsing the demonstration, final submission, and oral defense.

Progress reports retain actual preparation dates. The Week 15 reliability milestone was completed late during Week 16 rather than recorded as earlier work. The course's development-consistency coefficient remains subject to instructor verification.
