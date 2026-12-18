# Final submission package

Prepared December 18, 2026 for **Michael Bryan Mandey**, CSS 4007, **Level C**.

Repository: [css4007-ai-agents-final-Michael_Bryan](https://github.com/MICHAELCUY-lang/css4007-ai-agents-final-Michael_Bryan).

The release reference [final-submission-2026-12-18](https://github.com/MICHAELCUY-lang/css4007-ai-agents-final-Michael_Bryan/tree/final-submission-2026-12-18) identifies the complete source, report, and evidence snapshot. Read its full commit with:

```powershell
git rev-parse final-submission-2026-12-18
```

The delivered `FINAL_SUBMISSION-<short-hash>.txt` also records the full Git commit, repository URL, verification results, and source ZIP SHA256. It is generated after the release commit so it identifies the exact package without placing a self-referential hash inside a commit.

## Included deliverables

| Requirement | Location |
| --- | --- |
| Source and CLI setup | [README](../README.md), `src/`, `.env.example` |
| Final report | [reports/final-report.md](../reports/final-report.md) |
| Proposal and weekly reports | [proposal](../reports/proposal.md), `reports/week-10.md` through `reports/week-17.md` |
| At least eight application tests | 72 application tests in `tests/`, plus 10 inherited starter tests |
| Test results | [82 passing final tests](../reports/evidence/final-tests.txt) |
| Tool selection/execution evidence | [final evaluation](../reports/evidence/final-evaluation.json) |
| Architecture and decisions | [architecture](architecture.md), [reliability](reliability.md) |
| Working demonstration commands | [demo and defense guide](defense.md) |
| AI usage statement | [final report disclosure](../reports/final-report.md#ai-assistance-disclosure) |

## Level C requirements mapping

| Requirement | Implementation or verification |
| --- | --- |
| Real LLM, input, prompting, validation, failures | `src/model-client.mjs`, `src/cli.mjs`, `src/study-planner.mjs`; provider, input, and schedule tests |
| Two meaningful registered tools | `list_assignments` and `get_study_capacity` in `src/study-tools.mjs` |
| LLM chooses which tools to use | Native `tool_calls` in `src/study-agent.mjs`; E01/E02/E03 and both call-order tests |
| Actual execution | Registered handlers read the configured, validated JSON snapshot |
| Results returned to the LLM | Assistant call messages followed by actual `role: tool` messages; HTTP workflow tests |
| Answers based on real results | E01/E02/E03 verify actual 180-minute workload and 240-minute capacity; CLI includes exact source facts |
| Requests without tools | E10 and no-tool automated tests |
| Argument validation | Tool-name/date/schema checks; E11; invalid/malformed-call tests |
| Tool failure and unavailable data | E08/E09, structured errors, recovery and repeated-failure tests |
| At least eight test cases | 72 application tests; final test output records 82 including starter utilities |
| Execution logs | JSON Lines under `.private/traces`; synthetic exported traces in final evaluation |

## Verify and demonstrate

```powershell
node --test
node scripts/final-check.mjs
node src/cli.mjs --agent "Buat jadwal belajar tugas saya dari 2026-12-17 sampai 2026-12-20 berdasarkan tugas dan waktu tersedia." --schedule --data data/week-16.json
```

The source ZIP contains tracked source, instructions, reports, and synthetic evidence. Ollama/model weights, credentials, Git internals, and private runtime logs are not included. A new computer needs Node.js and Ollama/model installation as described in the README.

The course submission portal and oral defense are separate student actions. This package records the completed software and reproducible demonstrations; it does not claim that an instructor has graded it or that a student presentation has already occurred.
