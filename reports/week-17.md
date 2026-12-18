# Semester Week 17 Progress Report

## Completed Work

Prepared the final source/report package on December 18, 2026, before the scheduled December 21-22 final window. Re-ran the complete automated suite and actual local-model evaluation, finalized the README and submission guide, preserved course instructions in `COURSE.md`, and added final package checks. This records early preparation, not development activity during the future Week 17 window or an oral defense that has not happened.

## Important Commits

- [`010a52ffda0fc2be017b1a715acbfde469620539`](https://github.com/MICHAELCUY-lang/css4007-ai-agents-final-Michael_Bryan/commit/010a52ffda0fc2be017b1a715acbfde469620539), dated December 18: final submission checks, README, preserved course instructions, submission mapping, and fresh final evidence.
- Final source/report snapshot: [`final-submission-2026-12-18`](https://github.com/MICHAELCUY-lang/css4007-ai-agents-final-Michael_Bryan/tree/final-submission-2026-12-18). The release's full commit is supplied with the delivered submission metadata and can be resolved with `git rev-parse final-submission-2026-12-18`.

## Current Functionality

The completed Level C implementation provides native model-selected assignment and capacity tools, actual validated local-data execution, results returned to the LLM, direct answers without tools, structured errors, execution logs, and optional validated scheduling. Source, setup instructions, proposal, reports, test results, tool evidence, architecture, and AI disclosure are included. The CLI and model setup remain documented for both the existing laptop and a fresh clone.

## Problems Encountered

The remaining submission files had an empty Week 17 report and a candidate final report. The previous README mixed application setup with the full assignment specification. The final Git hash cannot be placed inside the same commit it identifies without changing that hash.

## Solutions

Finalized the reports and separated concise application instructions from preserved course rules. Added checks for reports through Week 17, final-report sections, local documentation links, and recorded final evidence. A fixed release tag and a generated external submission metadata file identify the exact final commit and archive checksum.

All 82 automated tests passed again: 72 application tests and 10 inherited starter tests. All twelve final evaluation cases passed: eleven invoked Qwen3 0.6B via Ollama 0.40.17 and one verified missing-date blocking with no model access. See [final test output](evidence/final-tests.txt), [final evaluation](evidence/final-evaluation.json), [final report](final-report.md), and [submission mapping](../docs/submission.md).

## What I Learned

A final package must be reproducible from tracked source, with clear setup and evidence links. Passing an expected-failure test is different from producing a successful schedule. A release tag plus post-commit metadata identifies the delivered source without a self-referential hash. Recorded preparation dates and actual classroom activity should remain distinct.

## Next Week

No further feature development is required for the submitted Level C scope. The student should rehearse the documented demonstration, submit the repository URL and supplied full commit hash through the course channel, and attend the technical defense. The package does not claim that the portal submission, oral defense, or instructor assessment has occurred. Codex assisted with final verification, documentation, packaging, and repository updates.
