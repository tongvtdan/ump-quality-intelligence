# QIA local-reopen example design

Hypothetical design. Check the implemented storage and workspace boundaries before adapting it. Follow the [UI guide](../../../DESIGN.md) for user feedback.

## Decisions and traceability

| Requirement | Smallest proposed mechanism | Check |
| --- | --- | --- |
| [R1](requirements.md#r1) | Restore the saved drawing, characteristic IDs, measurements, and normalized positions before rendering | Storage round-trip and offline browser relaunch |
| [R2](requirements.md#r2) | Keep the previous committed snapshot and report the failed write while retaining the current edits | Inject a failed write and reopen the previous snapshot |
| [R3](requirements.md#r3) | Replace the snapshot using stable project and characteristic IDs | Retry, reopen, and compare IDs and balloon counts |
| [R4](requirements.md#r4) | Treat an empty characteristics table as valid | Reopen the drawing and verify the first balloon can be placed |

## Ownership and data flow

Drawing workspace → local project store → browser storage. Reopening follows the reverse path. The workspace owns save feedback. The [proposed pure core](../../architecture/overview.md#package-boundaries) owns geometry and inspection status.

The drawing workspace will live in `apps/web`. Verify the actual adapter and schema before choosing the edit locations.

Inspect whether the storage adapter can replace the snapshot atomically. If the project spans multiple records, use one supported transaction for the affected records. Check the committed result in actual browser storage.

## Failure and verification strategy

Keep unsaved edits visible on failure and provide a Retry action. Check the write failure and retry through the storage boundary, then relaunch the actual app in the same browser profile with network access disabled. Use text for feedback and verify keyboard access to Retry.

Review the plan and acceptance cases before adding a migration if one becomes necessary.

See [task dependencies](tasks.md) and the [example activity record](activity.md).
