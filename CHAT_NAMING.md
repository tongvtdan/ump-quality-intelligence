# Chat naming

QIA uses numbered chat titles. Keep identity, confirmation evidence, and assignments in the project record below, or link to the authoritative ledger. Naming never authorizes creating, messaging, moving, or bulk-renaming chats.

## Project configuration

Use `QIA-NN | <Task or Subsystem>`. This project uses one counter across all environments and records the environment separately in the ledger. Preserve valid existing titles and assigned numbers.

For a task focused on a verified GitHub issue, use `QIA-NN | #<issue> <Task or Subsystem>`. Qualify it as `owner/repo#<issue>` if the repository is ambiguous. The chat sequence remains independent of issue and task IDs.

If identity, environment, title access, or safe numbering cannot be verified, silently skip naming and continue substantive work. Explain a limitation only if asked.

Projectless chats use a concise descriptive title with no prefix or sequence.

## Project record

- Project / confirmed prefix: QIA (Quality Intelligence Assistant).
- Confirmation source / date: Dan Tong in the project chat, 1 December 2026: "QIA-NN is ok".
- Inventory coverage: QIA session history in VS Code on Dan's Mac and the read-only local Codex index, including archived sessions for this checkout. The local index does not cover other hosts or platforms.
- Authoritative ledger: the assignment table below.

| Number | Environment | Saved title or reservation | Reference / confirmation | State |
| --- | --- | --- | --- | --- |
| 01 | Codex | QIA-X-01 \| Project Setup and M0 Foundation | Dan confirmed the first assignment on 1 December 2026. Saved title verified in VS Code session history. | Verified |
| 02 | Codex | QIA-X-02 \| M1 Inspection Limits and Status | Dan assigned 02 in the M1 chat on 1 December 2026. Saved title verified in the VS Code chat header and session history. The local Codex index shows `Implement QIA M1 inspection status`. | Verified |
| 03 | UNKNOWN | UNKNOWN title | Dan reported on 3 December 2026 that numbering had reached QIA-X-04. Title and environment not inventoried. | Recorded from Dan's report |
| 04 | UNKNOWN | UNKNOWN title | Dan reported on 3 December 2026 that QIA-X-04 is the highest assigned number. Title and environment not inventoried. | Recorded from Dan's report |
| 05 | Claude Code | QIA-X-05 \| M2 PRD Review and T2 Goal | Dan assigned 05 in this chat on 3 December 2026. This chat continued from a Codex handoff transcript. Saved title not yet verified. | Reserved |

When upgrading, retain every existing assignment and reservation, including its evidence. Keep the existing ledger authoritative until any transfer is reconciled.

## Assignment procedure

1. Verify the actual project, environment, current title, and stored naming instructions.
2. Preserve existing valid assignments, including legacy titles unless an individual correction is authorized.
3. Inspect available project chats, archives, recorded assignments, linked platform histories, and other accessible hosts. Record inventory coverage and limitations; a capped listing is partial evidence.
4. Resolve identity conflicts, duplicate assignments, or ambiguous numbering before allocating. Never reuse a recorded number, fill a historical gap, merge project counters, or claim a partial inventory is complete.
5. Use one more than the highest recorded or reserved number across inspected assignments as a candidate. If checked evidence shows no linked platform/host assignments, the checked local maximum plus one is a candidate; UNKNOWN linked coverage is not evidence of absence.
6. Recheck concurrent assignments and reserve the candidate in the shared record under exclusive writer ownership before setting the title. If a shared record or exclusive ownership cannot be established, skip allocation rather than claim a collision-free number.
7. Use a supported native title setter, then verify the saved title. Only then mark the reserved record verified and record the saved title/reference. A response heading is not a sidebar rename. An unverified or failed attempt keeps its reservation pending until explicitly resolved; do not silently free or reuse it.

Use at least two digits; after 99 continue to 100 without wrapping. Retain existing larger numbers and reserved assignments. If safe allocation remains uncertain, skip naming and continue work.

Do not read credentials, use private web APIs, or write app databases to obtain a title or inventory. Use a read-only local inventory helper only when explicitly configured and authorized for that environment; record its host/platform limits.

## Fictional example

These hypothetical titles use the Quality Intelligence Assistant’s confirmed `QIA-NN | <Task>` format. All environments draw from the same project counter.

| Assignment | Environment | Meaning |
| --- | --- | --- |
| QIA-01 \| Inspection Limits | Codex | First example assignment |
| QIA-02 \| Drawing Ballooning | ChatGPT Chat | Shared project counter |
| QIA-03 \| FAI Workbook Export | ChatGPT Work | Shared project counter |
| QIA-04 \| Reopen a Local Project | Codex | Next candidate after checking all recorded assignments |

Renaming the first task after an authorized scope correction keeps `01`. If the inventory later reveals an archived `QIA-07 | AS9102 Form Mapping` assignment and `07` is the highest recorded number, `08` becomes the next candidate even if `05` and `06` are absent from the available listing.
