# Study Planner architecture

## Structured scheduling (Week 12)

The current application has two paths. A normal text question gets a free-text model answer. A `--plan` request loads structured data, asks the model to rank assignments, and allocates sessions in application code. Earlier deadlines take precedence; the model's ranking chooses between assignments with the same deadline.

```mermaid
flowchart TD
    A[CLI --plan file.json] --> B[Read JSON and validate input]
    B --> C[Build prompt and JSON schema]
    C --> D[Local Ollama chat API: assignment priority]
    D --> E[Parse JSON and validate the priority list]
    E --> F[Allocate sessions by deadline and AI priority]
    F --> G[Validate sessions and calculate remaining work]
    G --> H[Print readable schedule or JSON]
    B -->|Invalid input| X[Print error and exit 1]
    D -->|Unavailable or timed out| X
    E -->|Malformed output| X
    F -->|Invalid schedule| X
```

| File | Responsibility |
| --- | --- |
| `src/cli.mjs` | Parse commands, read the input file, display output and errors |
| `src/model-client.mjs` | Send an HTTP request to Ollama and validate the chat response envelope |
| `src/study-planner.mjs` | Build the priority prompt/schema, parse the model proposal, call the allocator, and format accepted plans |
| `src/plan-validation.mjs` | Validate dates, data, and the priority order; allocate sessions; enforce constraints and calculate totals |
| `scripts/live-check.mjs` | Run real-model examples and record outputs, expected totals, and timings |

For example, the synthetic normal fixture contains an AI task needing 90 minutes on November 22. The allocator splits it into 60- and 30-minute sessions on that day. Their combined 90 minutes match both the task estimate and that day's budget. Moving the second session to November 23 would violate the task's deadline. When two tasks share a deadline and there is not enough time for both, the model's order determines which receives time first.

The constrained fixture has 150 minutes of work but only 30 known available minutes. November 23 explicitly has zero minutes; November 24 has no availability record. A useful accepted plan schedules 30 minutes and reports the other 120 minutes as remaining. Missing data is reported separately from a known zero.

JSON schema constrains the model's output to an array of supplied task IDs. JavaScript also checks that every task appears exactly once. The allocator works from the original data, so the model cannot change dates, workload estimates, or availability by returning extra fields. A separate validator checks the resulting sessions and computes all totals.

Initial live tests asked the small model to generate session dates and minutes. It underallocated a 90-minute assignment and proposed work after its deadline. The recorded initial results led to the priority-list design. The final live examples check 210 scheduled minutes in the normal case and 30 scheduled/120 remaining minutes in the constrained case. These examples do not assess the semantic quality of every priority ranking or free-text study answer.

## Tool integration (Week 13)

`--agent` uses `src/study-agent.mjs` and `src/study-tools.mjs` to select and execute tools through Ollama's native tool-calling protocol. The separate `--plan` command still loads its file directly. See the [tool integration guide](tool-integration.md) for definitions, traces, limits, and examples.

```mermaid
flowchart TD
    A[User request] --> B[LLM with two registered tools]
    B -->|No tool needed| G[Answer]
    B -->|Model-selected calls| C[Validate tool name and date arguments]
    C --> D[Read one local-data snapshot]
    D --> E[Real data or structured error]
    E --> F[Append tool messages and record events]
    F --> B
    G --> H[Add exact tool facts and unknown-data notes]
```

The application does not choose tools by matching request keywords or call the tools in a fixed sequence. It executes the model's returned `tool_calls`. A five-round/eight-call budget prevents indefinite repetition. This is a bounded C-level tool-calling workflow, without claiming the autonomous planning or research requirements of Level A.

## Connected agent scheduling (Week 14)

`--agent --schedule` adds a completion check in `src/agent-schedule.mjs`. It accepts one pair of successful results with matching dates and known assignment coverage. The existing priority model, allocator, and validator then turn the retrieved data into the displayed schedule. Missing calls or mismatched ranges block the plan rather than triggering a hidden file read.

Unexpected tool exceptions become structured errors. Results are tracked for each lookup (tool and arguments); unresolved failures produce a failed status and nonzero CLI exit. The final trace includes scheduling and priority events. See [the agent workflow](agent-workflow.md) for the full diagram and demonstrations.

## Reliability and evaluation (Weeks 15-16)

The provider timeout covers both connection and response-body reading. Truncated generations and malformed tool-call batches are rejected. The agent checks returned records and totals before trusting a successful result. `src/tool-state.mjs` tracks each lookup by tool name and arguments, which prevents another range's success from masking a failure or an old success from replacing a newer failure.

Schedule mode extracts an explicit ISO date range from the request before calling the model. The model still selects the registered tools, but their dates must match the requested planning range. Missing or invalid dates return a blocked status without model access. The twelve-case matrix includes distinct workload/capacity totals, English and Indonesian schedules, incomplete data, unavailable files, no-tool advice, and the missing-date gate. See [evaluation results](../reports/evaluation.md).
