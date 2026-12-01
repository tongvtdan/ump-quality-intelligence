# QIA local-reopen walkthrough

This hypothetical QIA bug illustrates how to investigate a persistence problem and record evidence. Application checks are PENDING.

## First task

“A balloon moves after reopening a saved drawing. Save a synthetic PDF with two balloons at distinct positions and one in-limit measurement. Relaunch offline in the same browser profile and compare the saved and restored positions. Show where they first differ.”

Record the app candidate and browser. Give one characteristic a measurement and leave the other unmeasured. Compare the drawing and characteristic IDs, sample values, and normalized balloon coordinates at save, in browser storage, and after relaunch. If the decoded coordinates match storage, check how the viewer maps them to the page.

## When the fix grows

If storage, retry, and UI feedback need separate changes, use the [requirements](../docs/specs/qia-local-reopen-example/requirements.md), [design](../docs/specs/qia-local-reopen-example/design.md), [tasks](../docs/specs/qia-local-reopen-example/tasks.md), and [activity record](../docs/specs/qia-local-reopen-example/activity.md).

## Evidence to return

| Check | What to record for the actual candidate | Example state |
| --- | --- | --- |
| Storage round-trip | Candidate, command, exit status, stored and restored IDs, coordinates, and measurements. Identify the storage used. | PENDING |
| Offline relaunch | Browser profile, relaunch steps, restored drawing, both rendered positions, and row statuses. | PENDING |
| Failed save and retry | Injected failure, prior committed snapshot, visible Retry action, and the characteristic count and positions after retry. | PENDING |

An in-memory round-trip and a browser relaunch need their own results. A mismatch in storage points to the write path. Correct stored values with incorrect decoded values point to the load path. Correct decoded values with a misplaced balloon point to rendering.

## Handoff example

**Outgoing agent (Codex).** In [project state](../PROJECT_STATE.md), link the task and its activity record, identify the checked candidate, and preserve any pending checks. In this scenario the relaunch check is PENDING.

**Incoming agent (Claude Code or Gemini CLI).** “Resume the QIA local-reopen task. Compare the recorded candidate with the current tree. Reproduce the two-balloon offline relaunch and return the first boundary where positions differ, with the command result or manual observation.”

## Chat naming example

In the [hypothetical naming example](../CHAT_NAMING.md#fictional-example), `QIA-04 | Reopen a Local Project` keeps `04` across a handoff if that title has already been assigned.
