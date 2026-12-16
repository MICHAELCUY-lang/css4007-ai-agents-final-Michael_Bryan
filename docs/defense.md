# Study Planner Agent: demo and defense

Use the original project folder:

```powershell
cd "C:\Users\Bryan\Documents\ChatGPT\AI FINAL\study-planner"
.\scripts\start-ollama.ps1
node --test
```

The project uses Node.js 22+ with built-in modules and local Ollama. Pull `qwen3:0.6b` if it is not already installed. A fresh clone does not include portable binaries or model weights. The JSON fixtures are synthetic demonstration data.

## Ten-minute walkthrough

1. **Three minutes: working demo.** Run the Indonesian schedule request below. Show that two native tool calls retrieve tasks and time independently, then the priority request and allocator produce 180 scheduled minutes. Next show the limited fixture: 30 scheduled minutes and 210 unfinished.
2. **Two minutes: architecture.** Explain the flow: request validation, LLM tool selection, argument checks, real function execution, result messages back to the model, priority generation, allocation, and plan validation. Show `docs/architecture.md`.
3. **Three minutes: unseen input.** Change the range, remove a day's availability, or select a missing file. Show unknown-data reporting or a nonzero failure exit instead of a fabricated plan.
4. **Two minutes: questions.** Explain the responsibilities below and show the recorded evaluation.

```powershell
node src/cli.mjs --agent "Buat jadwal belajar tugas saya dari 2026-12-17 sampai 2026-12-20 berdasarkan tugas dan waktu tersedia." --schedule --data data/week-16.json
node src/cli.mjs --agent "Create a schedule from 2026-12-17 to 2026-12-20." --schedule --data data/week-16-limited.json --json
node src/cli.mjs --agent "How many study minutes are available from 2026-12-17 to 2026-12-20?" --data data/week-16.json --json
node src/cli.mjs --agent "Give two general tips for staying focused while studying. Do not look up my personal data." --json
node src/cli.mjs --agent "Create a schedule from 2026-12-17 to 2026-12-20." --schedule --data data/missing.json --json
```

The missing-file example is expected to exit with code 1. Default logs are written under `.private/traces`; JSON output includes the selected calls and their results. Explain the validated `answer` separately from the unvalidated raw `model_answer`.

## Explain the code in your own words

| Question | Explanation to understand |
| --- | --- |
| Why is this Level C? | The LLM chooses between at least two meaningful tools, executes real lookups through the program, and receives their results before answering. |
| Who selects the tool? | The model's native `tool_calls`, not a fixed sequence based on request keywords. |
| What do the tools do? | One reads assignment deadlines/workload; the other reads available daily minutes. Both use a validated local JSON snapshot. |
| Why calculate sessions in JavaScript? | The small model made arithmetic/deadline errors in earlier live tests. The model ranks tasks; deterministic code enforces capacity and deadlines. |
| What happens when data is missing? | Missing availability remains unknown and unused. Incomplete assignment coverage blocks a complete-workload schedule. Missing files return structured errors. |
| What stops the agent? | A final no-tool response ends selection. Five rounds/eight calls bound repetition. A nonempty schedule adds one priority request. |
| How does error recovery work? | A successful retry resolves the same lookup; a different range cannot erase the failure. Corrected invalid arguments can recover. |
| What is tested? | 82 automated tests plus 12 fixed evaluation cases, including two languages, different totals, missing data, and blocked dates. |
| What data is stored? | Local synthetic assignments/availability and observable execution traces; no API key is required. |
| What are the limits? | Free-text errors and unseen tool choices remain possible; plans use daily budgets without times, breaks, or task dependencies. |

Before final submission, rehearse without reading this table, run the current examples, and record the current commit using `git rev-parse HEAD`. The final deadline in the course specification is December 22, 2026, 23:59 at UTC+05:00. The actual in-person demonstration and grading remain the student's and instructor's steps.
