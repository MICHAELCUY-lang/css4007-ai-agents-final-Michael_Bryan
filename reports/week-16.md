# Semester Week 16 Progress Report

## Completed Work

Completed evaluation and reliability improvements on December 17, 2026, within the December 14-20 reporting window. Finished the delayed Week 15 milestone, added current synthetic data and a twelve-case evaluation matrix, ran the full suite and local Qwen3 checks, analyzed the initial failure, updated the implementation, and prepared demonstration/defense notes.

## Important Commits

- [`f4e0491ed80fb686bc019eff1b6e86f96e134ba7`](https://github.com/MICHAELCUY-lang/css4007-ai-agents-final-Michael_Bryan/commit/f4e0491ed80fb686bc019eff1b6e86f96e134ba7): strengthen reliability, add 13 regression tests and a reproducible evaluation matrix, preserve initial/final results, and document the demo.

## Current Functionality

The Level C agent chooses assignment/capacity tools, executes local-data lookups, returns actual results or errors to the model, and supports general questions without tools. Schedule mode validates explicit ISO dates, requires matching successful results, obtains model priorities, then allocates and validates sessions in code. Failures have explicit outcomes and logs. The current normal example has 180 minutes of work and 240 available minutes; its schedule completes all 180. The limited example schedules 30 and reports 210 minutes unfinished.

## Problems Encountered

The initial evaluation passed 11/12 cases. A schedule request without dates caused the model to invent lookup dates and fail instead of asking for the missing range. Raw model prose also sometimes supplied unsupported daily figures or called an incomplete schedule complete. The validated display already avoided using that narrative as a schedule, but missing user constraints needed an application-level check.

## Solutions

Added the missing-date gate and exact schedule-range checks, then reran the matrix. All 12 cases passed: 11 invoked Qwen3 0.6B via Ollama 0.40.17, and one verified that missing dates block before model access. Cases cover both tools separately, different workload/capacity totals, English/Indonesian schedules, limited/unknown time, complete empty results, unknown coverage, missing files, general advice, and subrange lookup.

All 82 automated tests passed, comprising 72 application tests and 10 inherited starter tests. The final twelve-case run recorded an upper-middle duration of 670 ms and maximum of 1,438 ms; these are one-run local observations including a zero-model gate, not a benchmark. See [evaluation report](evaluation.md), [initial results](evidence/week-16-evaluation-initial.json), [final results](evidence/week-16-evaluation.json), and [automated output](evidence/week-16-tests.txt). The real CLI Indonesian schedule command was also verified.

## What I Learned

An evaluation needs distinct workload/capacity values to reveal when one fact is inferred from another. It must distinguish a passing expected-failure test from a successful application outcome. Raw model claims can remain wrong even when the displayed, program-validated schedule is correct. Preserving the failed initial run makes the improvement and its limits reviewable.

## Next Week

For Week 17, rehearse the ten-minute demonstration and unseen cases, verify setup on the presentation machine, record the current submission hash, and submit the final report/repository before December 22 at 23:59 (UTC+05:00). The [defense guide](../docs/defense.md) and current final-report candidate support preparation. Actual submission and oral defense have not yet occurred. Codex assisted with implementation, failure analysis, automated/live evaluation, documentation, and reports.
