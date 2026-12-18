# Study Planner Agent

CSS 4007 final project by Michael Bryan Mandey. Selected level: **C / Intermediate**.

The agent helps students look up coursework, compare workload with free time, and create a validated study schedule. A local Qwen3 model chooses between two read-only tools, receives their real results, and answers in English or Indonesian. For scheduling, the model ranks tasks while JavaScript enforces deadlines and daily minute budgets.

Final source/report package prepared **December 18, 2026**. Release reference: [final-submission-2026-12-18](https://github.com/MICHAELCUY-lang/css4007-ai-agents-final-Michael_Bryan/tree/final-submission-2026-12-18).

## Install and run

Use **Node.js 22+** and [Ollama](https://ollama.com/download). No external npm packages or API key are required.

```powershell
git clone https://github.com/MICHAELCUY-lang/css4007-ai-agents-final-Michael_Bryan.git
cd css4007-ai-agents-final-Michael_Bryan
ollama pull qwen3:0.6b
node src/cli.mjs --help
```

Ensure the Ollama server is running. On an installed CLI, start it with `ollama serve` if necessary. The existing Windows checkout also supports `.\scripts\start-ollama.ps1` with its portable runtime under `.private`. Binaries and model weights are excluded from the repository and archive.

The tested model is `qwen3:0.6b`. To override the model/endpoint, copy `.env.example` to `.env`, edit it, and use `node --env-file=.env ...`. Larger models are configurable but are not covered by the recorded final evaluation.

## Demonstration

These examples replay synthetic December 17-20 coursework data. Dates are explicit calendar days, so the fixtures remain usable after those dates.

```powershell
node src/cli.mjs --agent "Which assignments are due from 2026-12-17 to 2026-12-20?" --data data/week-16.json
node src/cli.mjs --agent "How many study minutes are available from 2026-12-17 to 2026-12-20?" --data data/week-16.json
node src/cli.mjs --agent "Buat jadwal belajar tugas saya dari 2026-12-17 sampai 2026-12-20 berdasarkan tugas dan waktu tersedia." --schedule --data data/week-16.json
node src/cli.mjs --agent "Create a schedule from 2026-12-17 to 2026-12-20." --schedule --data data/week-16-limited.json --json
node src/cli.mjs --agent "Give two general tips for staying focused while studying. Do not look up my personal data."
```

The normal fixture has **180 minutes of work** and **240 available minutes**. The constrained fixture schedules **30 minutes**, reports **210 minutes unfinished**, and leaves two unknown days unused. General advice can use zero tools.

| Command or option | Behavior |
| --- | --- |
| `--agent "request"` | Native LLM-selected tools, or a direct answer |
| `--schedule` | Build a validated plan from successful matching tool results |
| `--data file.json` | Select a synthetic or user-supplied data file |
| `--json` | Include machine-readable answer, outcomes, and execution events |
| `--trace new-file.jsonl` | Choose a new log file; existing files are not overwritten |
| `--plan file.json` | Schedule directly from the validated file with AI priorities |
| `--check file.json` | Validate the file without accessing a model |

The historical default data file is `data/week-12.json`; select `--data data/week-16.json` for the current demonstration. See [data format and examples](data/README.md).

## Architecture and tool use

```mermaid
flowchart LR
    A[Student request] --> B[LLM selects tools]
    B --> C[Validate and execute]
    C --> D[Return actual results]
    D --> B
    B --> E[Grounded answer]
    E -->|Schedule requested| F[AI priorities]
    F --> G[Allocate and validate sessions]
```

| Registered tool | Purpose |
| --- | --- |
| `list_assignments(start_date, end_date)` | Read tasks due in the inclusive range and total their workload |
| `get_study_capacity(start_date, end_date)` | Read known daily availability, total minutes, and identify missing dates |

The LLM chooses calls rather than a fixed sequence. Both tools read one validated local-data snapshot per request. Real results or structured errors return to the model. See [tool definitions](docs/tool-integration.md), [architecture](docs/architecture.md), and [workflow](docs/agent-workflow.md).

Schedule mode needs one ISO day or a single chronological `YYYY-MM-DD` start/end range of at most 31 days. Missing/ambiguous dates block before model access. Tool dates must match the requested range. Unknown assignment coverage blocks a complete-workload plan; unknown availability permits a partial plan using known days only.

Unresolved tool failures return `failed`; incomplete scheduling inputs return `blocked`. Both exit with code 1. Model errors also exit with code 1. A completed plan can still contain unfinished work, which is shown explicitly.

Default execution logs are private JSON Lines files under `.private/traces`. They contain selected arguments/results and status, without raw user requests or model reasoning. Human-readable output includes exact tool facts. In JSON, `model_answer` is raw model prose; the validated schedule is in `plan` and the displayable `answer`.

## Final verification

```powershell
node --test
node scripts/final-check.mjs
node scripts/evaluate-agent.mjs --output reports/evidence/final-evaluation.json
```

The final run passed **82/82 tests** (72 application tests and 10 starter tests) and **12/12 evaluation cases**. Eleven evaluation cases invoke the real model; one tests missing-date blocking with no model access. The matrix covers individual/both tools, distinct workload/capacity totals, English and Indonesian scheduling, limited time, missing files, unknown data, no-tool advice, and required dates.

- [Final test output](reports/evidence/final-tests.txt)
- [Final evaluation and traces](reports/evidence/final-evaluation.json)
- [Evaluation analysis and earlier failure](reports/evaluation.md)
- [Reliability fixes](docs/reliability.md)

The final checker validates reports through Week 17, the final-report sections, local documentation links, and recorded final evidence. Tests run without a model; live evaluation needs local Ollama.

## Submission and defense

- [Final report](reports/final-report.md)
- [Submission details and requirements mapping](docs/submission.md)
- [Ten-minute demo and defense guide](docs/defense.md)
- [Proposal](reports/proposal.md)
- [Week 17 preparation report](reports/week-17.md)
- [Course calendar, grading, diagnostic, and submission rules](COURSE.md)
- [Level C requirements](C.md)

The source/report package is ready for the student's course submission and oral demonstration. Preparation dates are recorded honestly; this package does not claim the oral defense has already happened.

## Limitations and AI assistance

The local small model can make mistakes in free-text narratives or choose incorrectly on unseen prompts. Schedule dates, minutes, and totals are checked outside the model. The application uses daily budgets, without time-of-day preferences, breaks, dependencies, or a complete overdue backlog. The examples are synthetic local records, not a university-system integration.

Codex assisted with the proposal, model client, tools, CLI, allocation/validation, tests, live evaluation, debugging, and documentation. The student remains responsible for explaining the implementation and presenting the final demonstration.
