# QIA local-reopen example tasks

Hypothetical task contracts. Verification is PENDING throughout and issue references are UNLINKED.

## T1

- Outcome: reproduce the position mismatch and identify the first boundary where saved and restored values differ.
- Requirements: [R1](requirements.md#r1), [R2](requirements.md#r2), [R3](requirements.md#r3), [R4](requirements.md#r4).
- Depends on: none
- Owner: implementation writer
- Scope: drawing workspace, save/load path, and focused checks using synthetic data.
- Acceptance: capture a two-balloon relaunch, a drawing with zero characteristics, and failed-write and retry observations.
- Check: compare the stored and restored IDs, coordinates, and measurements against an implemented QIA candidate.
- Verification state: PENDING
- Evidence: PENDING
- Issue: UNLINKED

## T2

- Outcome: preserve drawing state across save, restart, and retry.
- Requirements: [R1](requirements.md#r1), [R2](requirements.md#r2), [R3](requirements.md#r3).
- Depends on: T1
- Owner: implementation writer
- Scope: local project store and its direct callers. Save and reopen in the same browser profile.
- Acceptance: restored IDs, coordinates, and samples match the saved values. Failure preserves prior storage and retry leaves exactly two characteristics.
- Check: run the configured round-trip, injected-failure, and retry tests. Verify the result in actual browser storage after relaunch.
- Verification state: PENDING
- Evidence: PENDING
- Issue: UNLINKED

## T3

- Outcome: show saving, saved, failure, and empty-table states in the drawing workspace.
- Requirements: [R2](requirements.md#r2), [R4](requirements.md#r4).
- Depends on: T2
- Owner: implementation writer
- Scope: drawing workspace feedback and its focused UI checks.
- Acceptance: a failed save keeps edits visible and offers Retry. A drawing with zero characteristics offers the balloon tool.
- Check: exercise the actual failure and empty-table states and verify keyboard access to Retry and the balloon tool.
- Verification state: PENDING
- Evidence: PENDING
- Issue: UNLINKED

## T4

- Outcome: return a reviewable candidate with acceptance evidence and an offline relaunch demonstration.
- Requirements: [R1](requirements.md#r1), [R2](requirements.md#r2), [R3](requirements.md#r3), [R4](requirements.md#r4).
- Depends on: T2, T3
- Owner: coordinating agent; independent reviewer only when assigned and authorized
- Scope: candidate diff, relevant checks, demonstration, and review packet.
- Acceptance: each requirement has a verdict and evidence; required unavailable review remains PENDING.
- Check: run configured checks and the offline relaunch, failure, retry, and empty-table walkthrough. Return the review packet.
- Verification state: PENDING
- Evidence: PENDING
- Issue: UNLINKED
