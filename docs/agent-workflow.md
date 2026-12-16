# Week 14: tool results to a validated schedule

The Week 14 workflow connects the two model-selected tools to the existing schedule allocator. A schedule is created from the actual retrieved records, after both tools return the same date range. The model chooses tools and ranks the retrieved tasks; JavaScript allocates minutes and validates deadlines, estimates, and daily capacity.

```mermaid
flowchart TD
    A[Request with --agent --schedule] --> B[LLM selects registered tools]
    B --> C[Validate arguments and execute selected calls]
    C --> D[Return real data or errors to the LLM]
    D --> B
    B -->|Tool selection finished| E{Successful matching data?}
    E -->|No| F[Return failed or blocked status]
    E -->|Yes| G[LLM ranks retrieved assignment IDs]
    G --> H[Allocate sessions and validate the plan]
    H --> I[Print validated schedule and remaining work]
```

## Run the demonstration

Use Node.js 22 or later and a running Ollama server with `qwen3:0.6b`. From the repository root:

```powershell
node src/cli.mjs --agent "Buat jadwal belajar tugas saya dari 2026-12-01 sampai 2026-12-03 berdasarkan tugas dan waktu tersedia." --schedule --data data/week-14.json
node src/cli.mjs --agent "Create a study schedule from 2026-12-01 to 2026-12-03." --schedule --data data/week-14-limited.json --json
node src/cli.mjs --agent "Create a study schedule from 2026-12-01 to 2026-12-03." --schedule --data data/missing.json --json
```

Add `--env-file=.env` immediately after `node` when using model overrides. On the existing Windows checkout, `scripts/start-ollama.ps1` starts the portable runtime if needed.

All example assignments are synthetic. The normal fixture contains 240 minutes of work and 240 available minutes. The limited fixture schedules 30 minutes, leaves 210 minutes remaining, records December 2 as a known zero, and preserves December 3 as unknown.

The `--data` option matters: the agent's historical default fixture remains `data/week-12.json`. The new examples explicitly select Week 14 data. Plans cover the retrieved assignments due inside the requested range, rather than an inventory of every overdue or future task.

## Completion and errors

| Status | Meaning | CLI exit |
| --- | --- | --- |
| `completed` | The requested answer or validated schedule was produced; remaining work and unknown availability can still be reported | 0 |
| `failed` | A selected tool has an unresolved failure | 1 |
| `blocked` | A schedule lacks one matching pair of successful results or complete assignment coverage | 1 |

A failed tool returns a structured error to the model. Unexpected tool exceptions become `TOOL_EXECUTION_FAILED` without exposing internal paths. Invalid arguments or mismatched scheduling dates can recover after a corrected call. Other failures are resolved only by success for the same tool and arguments, so a different date range cannot hide them. Earlier errors remain in the trace. Unresolved failures replace an unsupported model claim of success in the displayed answer. The raw model text remains separately available as `model_answer` in JSON.

Schedule mode does not bypass a missing call by reading the data file itself. Different ranges are not merged, and unknown assignment coverage blocks a complete-workload schedule. Unknown availability can produce a partial allocation using only known days. Invalid priorities or model/API errors stop the run without accepting a schedule.

Since the Week 16 evaluation, schedule mode requires explicit ISO dates in the request and rejects model-selected dates that differ from that range. No dates, more than two distinct dates, invalid calendar dates, reversed dates, or a range longer than 31 days are blocked before model access. One distinct date means one calendar day.

The selection loop is bounded by five model rounds and eight tool calls. A successful nonempty schedule adds one structured priority request, so the default maximum is six model calls. `model_rounds` counts the selection conversation; `model_calls` also counts priority generation.

## Evidence

The trace records selected calls, returned results, scheduling start/completion, priority-response metadata, and final status. It does not record model reasoning. Default logs remain private in `.private/traces`; the committed examples use synthetic data.

```powershell
node --test
node scripts/live-workflow-check.mjs
```

The live checker writes `reports/evidence/week-14-live-workflow.json`. Its `status` describes the test result and `outcome` describes the application result; an expected failure can therefore be a passing test. The automated workflow tests also cover mismatched ranges, missing tool calls, corrected arguments, unexpected exceptions, invalid priorities, and CLI exit status.

The small model's tool choices and free-text accuracy remain model-dependent. Schedule mode displays the validated allocation, and the ordinary agent command still prints exact tool records beside its prose.
