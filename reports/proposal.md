# Project Proposal — Semester Week 10

## Project Title

Study Planner Agent

## Problem Description

Students often track assignments and free study time separately. When several deadlines overlap, it is easy to plan more work than fits into the available time or overlook an upcoming assignment. This project turns task and availability data into a study plan and shows which work still needs time.

## Target Users

University students who want to prioritize coursework around deadlines and limited study time.

## Selected Difficulty

C — Intermediate. The model will decide whether to look up assignments, calculate available study time, use both tools, or answer a general question directly.

## Expected Functionality

- Answer general study-planning questions and draft a plan using deadlines and estimates supplied in the request.
- Look up upcoming assignments and calculate study capacity when the user asks about a particular date range.
- Ground plans in user input and tool results. Ask for missing information and identify any work that exceeds the available time.
- Validate tool arguments and plan output, handle unavailable data, and record tool names and outcomes for the demonstration.

## Proposed Functions

| Function | Purpose | Input | Output | Dependencies |
| --- | --- | --- | --- | --- |
| `planStudy(request)` | Answer a direct study question without tools | Natural-language request | Study advice | Model client |
| `runStudyAgent(request, options)` | Coordinate model-selected tools and optional validated scheduling | Natural-language request and schedule option | Grounded answer or validated plan, status, and trace | Model client, tool registry, allocator, validator |
| `complete(messages, tools)` | Send chat context and registered tool definitions to the model | Chat messages and optional tool definitions | Text and model-selected tool calls | Node.js fetch and Ollama |
| `list_assignments(start_date, end_date)` | Find assignments due within an inclusive date range | ISO calendar dates | Assignment IDs, courses, deadlines and estimated minutes | Local assignments JSON |
| `get_study_capacity(start_date, end_date)` | Retrieve available study minutes for a date range | ISO calendar dates | Daily minutes and their sum, with unknown days identified | Local availability JSON |
| `validatePlan(plan, assignments, availability)` | Check the plan against the observed data | Proposed sessions, assignments and available minutes | Validated plan or a validation error | Session schema and tool data |

## Proposed Agent Tools

- `list_assignments` supplies the actual assignment records when a student asks what is due or which work to prioritize.
- `get_study_capacity` supplies time constraints when a student asks how much study time is available or whether their work fits.

Both tools read local data. The program will validate dates, reject calls outside the registered tools, and return tool results or a clear error to the model.

## Model Selection

Use Qwen3 4B through Ollama's local chat API. Qwen3 supports tool calling, and the local setup lets the prototype run without an API key. Use synthetic assignment and availability data in development and the demo.

Week 12 update (November 22): the live checks used `qwen3:0.6b` because the 4B download repeatedly stalled. The 4B model remains configurable but was not tested in this milestone.

Week 13 implementation update (prepared November 22): `qwen3:0.6b` is now the tested default for native tool selection. The 4B model remains an optional configuration for later evaluation.

## Architecture

```mermaid
flowchart TD
    A[Student CLI request] --> B[Validate request and build messages]
    B --> C[Ollama chat model]
    C -->|Tool call| D[Validate arguments and run registered tool]
    D -->|Tool result or error| C
    D --> E[Record tool outcome]
    C -->|Final answer| F[Validate and display response]
```

Week 12 implementation: the model returns a validated assignment priority list. Application code allocates sessions by earliest deadline, uses model priority for tied deadlines, and validates the resulting dates and minute totals. Initial live failures with model-generated sessions motivated this change. Registering and executing model-selected data tools remains Week 13 work.

Week 13 implementation: `--agent` registers both data tools, executes the model's native tool calls, returns real data or errors in tool messages, and records execution logs. The model can answer without tools. The separate `--plan` path continues to provide strict schedule validation.

Week 14 implementation (December 1): `--agent --schedule` creates a validated timetable only after matching successful data-tool results. Unresolved tool errors and incomplete planning inputs produce explicit failure/blocked outcomes, and corrected calls can recover. The live evaluation uses the existing Qwen3 0.6B model.

Weeks 15-16 update (completed December 17): strengthened response/time-out validation, per-range failure recovery, tool-result validation, and explicit scheduling-date checks. The initial twelve-case evaluation passed eleven cases; its missing-date failure led to a pre-model date gate. The final matrix passed all twelve cases, alongside 82 automated tests. Full results and limits are recorded in `reports/evaluation.md`. The reliability milestone was completed during Week 16 rather than its originally planned Week 15 window.

## Example Requests

1. “Which assignments are due from November 16 to November 22, 2026?”
2. “Plan my assignments for November 16–22, 2026 around my available study time. Tell me if any work won't fit.”
3. “How much study time do I have from November 16 to November 18, 2026?”
4. “How should I break a two-hour reading session into shorter blocks?”

## Evaluation Plan

Use fixed local data to test assignment lookup, capacity totals, a plan using both tools, a general question without tools, invalid dates, unknown dates, over-capacity work, and model or tool failure. Use simulated responses for repeatable application tests and then run the example requests with the actual model. Compare dates and totals with the fixture, verify the tool trace, and record mismatches and latency.

For each live example, record whether the model chose the expected tools and whether its final answer used the returned data correctly. Include a general study question with both tools available and an expected call count of zero. This evaluation design draws on [ToolFailBench](paper-selection.md).

## Weekly Milestones

| Week | Planned work |
| --- | --- |
| 10 | Proposal and architecture draft. The draft was prepared in Week 11. |
| 11 | Implement the CLI and Ollama adapter. Verify one live request when the model is available. |
| 12 | Define the session output and validate time totals. Create the local fixtures. |
| 13 | Register the two tools, validate their dates, and return real results to the model. |
| 14 | Exercise direct answers and multi-tool requests. Add trace output and handling for missing data. |
| 15 | Add tests for invalid arguments, malformed plans, and service failures. |
| 16 | Run the evaluation suite and live examples, record the results, and address failures. |
| 17 | Finalize documentation and report, submit the final commit, and defend the implementation. |

## AI Assistance

Codex assisted with drafting this proposal, implementing and testing the initial prototype, and identifying a paper to inform tool-use evaluation.
