# Semester Week 15 Progress Report

## Completed Work

The reliability milestone scheduled for December 7-13 was completed late on December 17, 2026, during Week 16. The repository contains no new development commit for the Week 15 window, and this report does not claim otherwise. The catch-up work strengthened provider failure handling, per-range recovery, tool-result validation, and schedule-date validation.

## Important Commits

- [`f4e0491ed80fb686bc019eff1b6e86f96e134ba7`](https://github.com/MICHAELCUY-lang/css4007-ai-agents-final-Michael_Bryan/commit/f4e0491ed80fb686bc019eff1b6e86f96e134ba7), dated December 17: reliability fixes, 13 new regression tests, evaluation cases/evidence, and documentation. This is a Week 16 commit, not evidence of Week 15 activity.

## Current Functionality

The agent rejects truncated model generations, malformed call batches, and inconsistent successful tool results. Timeouts cover response-body reading. Failure recovery is scoped to the actual lookup, so a success for another range cannot hide a data failure. Scheduling requires explicit valid dates and rejects model-selected dates outside that range. Existing native tool selection, no-tool answers, execution limits, and validated allocation remain available.

## Problems Encountered

Targeted tests reproduced six defects: slow-body timeouts reported as JSON errors, acceptance of truncated output, cross-range failure masking, reuse of stale successful results, malformed-call handling, and trust of malformed tool success. The first broader evaluation also found an invented-date lookup when the user had not supplied dates. Completion of the planned reliability work was delayed into Week 16.

## Solutions

Added stable provider error codes, batch preflight checks, record/total/coverage validation, and lookup state keyed by tool plus arguments. Added a pre-model gate for missing, ambiguous, or invalid planning dates and rejected dates that differ from the requested range. Retained failure events instead of rewriting them as successes. The final suite passed 82 tests, including 13 reliability tests; see [recorded tests](evidence/week-16-tests.txt) and [reliability analysis](../docs/reliability.md). Initial and final evaluation evidence is linked in [the evaluation report](evaluation.md).

## What I Learned

Valid JSON can still contain a truncated or semantically inconsistent response. A successful tool result needs validation, and recovery must refer to the failed lookup rather than any later call with the same name. Guarding required schedule dates in application code prevents the model from supplying missing user constraints.

## Next Week

The next scheduled milestone was Week 16 evaluation; it was completed on December 17 alongside the catch-up reliability work. See [Week 16](week-16.md) for the actual cases, results, failure analysis, and remaining preparation. Codex assisted with implementation, regression testing, evaluation, and documentation.
