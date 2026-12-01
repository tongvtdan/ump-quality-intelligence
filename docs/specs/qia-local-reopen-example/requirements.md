# QIA local-reopen example requirements

This hypothetical QIA scenario illustrates a feature bundle. Product acceptance and implementation evidence are pending.

Outcome: an inspector can resume work on a saved drawing with its balloons and measurements intact.

In scope: save and reopen in the same browser, normalized balloon coordinates, measurements, and feedback for empty data, failed saves, and retry.

Out of scope: login, cloud sync, project file exchange, and export.

## R1

Behavior: after a successful local save, reopening restores the drawing, characteristic IDs and balloon numbers, normalized balloon and target coordinates, and measurements.

Acceptance: save a synthetic PDF with two balloons at distinct positions, one with an in-limit measurement and one with no sample. Close and relaunch the app using the same browser profile. Reopen the project offline and verify the two positions, IDs, and measurements match the saved values. The measured row shows `OK` and the unmeasured row shows `OPEN`.

## R2

Behavior: a failed save preserves the last committed project and keeps unsaved edits visible with an explicit failure message.

Acceptance: move one balloon and inject a write failure. Verify that the move remains visible with failed-save feedback. Read the committed snapshot in the same browser profile and verify it still contains the last saved position and measurements.

## R3

Behavior: retrying a failed save persists the edits once under the same stable project and characteristic IDs.

Acceptance: clear the injected failure, retry, and reopen. Verify the new position and the same two characteristic IDs and balloon numbers.

## R4

Behavior: a saved drawing with zero characteristics reopens ready for the first balloon.

Acceptance: reopen a saved synthetic drawing with zero characteristics. Verify the drawing renders, the table is empty, and the balloon tool is available.

## Acceptance and uncertainty

All checks are PENDING until run against an implemented QIA candidate.

Continue with [technical design](design.md), [tasks](tasks.md), and [activity](activity.md).
