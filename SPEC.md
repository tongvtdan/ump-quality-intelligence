# Feature index and roadmap

Add an entry when a change needs a technical decision and several dependent tasks. Keep a small fix's outcome, reproduction, and acceptance in the request or issue. Each feature folder follows the [bundle format](docs/specs/README.md).

## Roadmap

Product scope is in the [PRD](PRD.md). Porting waves are in the [reuse map](docs/reference/reuse-map.md). M0 is in progress. Status values are Not started, In progress, and Done.

| Milestone | Outcome | Depends on | Status |
| --- | --- | --- | --- |
| M0 Foundation | Documentation, MIT license, QIA short name, workspace, CI, and synthetic fixtures | Approved [stack](docs/architecture/overview.md#stack) | In progress (workspace and CI configuration in place, hosted application CI pending) |
| M1 Trust core | Ported and tested limits, status, parsing, units, occurrences, balloon geometry, sample entry (wave 1) | M0 workspace | Not started |
| M2 Local product | PDF viewer, manual ballooning, characteristics table, measurements, local save and project file, ballooned PDF and basic workbook | M1 | Not started |
| M3 Customer fidelity | AS9102 forms 1 to 3, customer template mapping, batch export, spreadsheet-library spike (wave 2) | M2 | Not started |
| M4 Capture assist | Text capture, OCR with self-hosted assets, auto-balloon candidates with review (wave 3) | M2 | Not started |
| M5 Ecosystem and cloud | Inspection plan import and result export with Quote Intelligence, optional Supabase sync and supplier sharing (wave 4) | M3, schemas agreed with Quote Intelligence | Not started |

Suggested first feature bundles, to create when M0 closes: `trust-core-port` (M1), `local-project-file` (M2), `customer-template-export` (M3).

## Feature bundles

The table illustrates the bundle format with a hypothetical QIA issue. Active feature bundles will be added when their scope is agreed.

| Outcome | Accepted behavior | Technical design | Work and evidence |
| --- | --- | --- | --- |
| A saved QIA drawing reopens with its balloon positions and measurements intact (hypothetical example) | [Requirements](docs/specs/qia-local-reopen-example/requirements.md) | [Design](docs/specs/qia-local-reopen-example/design.md) | [Tasks](docs/specs/qia-local-reopen-example/tasks.md) and [activity](docs/specs/qia-local-reopen-example/activity.md) |

Track issue status in the location chosen in [the workflow](WORKFLOW.md).
