# Feature index and roadmap

Add an entry when a change needs a technical decision and several dependent tasks. Keep a small fix's outcome, reproduction, and acceptance in the request or issue. Each feature folder follows the [bundle format](docs/specs/README.md).

## Roadmap

Product scope is in the [PRD](PRD.md). Porting waves are in the [reuse map](docs/reference/reuse-map.md). M0 and M1 are in progress. Status values are Not started, In progress, and Done.

| Milestone | Outcome | Depends on | Status |
| --- | --- | --- | --- |
| M0 Foundation | Documentation, MIT license, QIA short name, workspace, CI, and synthetic fixtures | Approved [stack](docs/architecture/overview.md#stack) | In progress (workspace and CI configuration in place, hosted application CI pending) |
| M1 Trust core | Ported and tested limits, status, parsing, units, occurrences, balloon geometry, sample entry (wave 1) | M0 workspace | In progress (limits and status done and reviewed; remaining slices in [trust-core-port](docs/specs/trust-core-port/tasks.md)) |
| M2 Local product | PDF viewer, manual ballooning, characteristics table, measurements, local save and project file, ballooned PDF and basic workbook | M1 | Not started |
| M3 Customer fidelity | AS9102 forms 1 to 3, customer template mapping, batch export, spreadsheet-library spike (wave 2) | M2 | Not started |
| M4 Capture assist | Text capture, OCR with self-hosted assets, auto-balloon candidates with review (wave 3) | M2 | Not started |
| M5 Ecosystem and cloud | Inspection plan import and result export with Quote Intelligence, optional Supabase sync and supplier sharing (wave 4) | M3, schemas agreed with Quote Intelligence | Not started |

Active bundle: [trust-core-port](docs/specs/trust-core-port/requirements.md) (M1). Suggested next bundles: `local-project-file` (M2), `customer-template-export` (M3).

## Feature bundles

The first row is the active bundle. The second row illustrates the bundle format with a hypothetical QIA issue.

| Outcome | Accepted behavior | Technical design | Work and evidence |
| --- | --- | --- | --- |
| Remaining M1 slices (units, parsing, occurrences, samples, balloon geometry, model) are ported with their tests and conservative status behavior | [Requirements](docs/specs/trust-core-port/requirements.md) | [Design](docs/specs/trust-core-port/design.md) | [Tasks](docs/specs/trust-core-port/tasks.md) and [activity](docs/specs/trust-core-port/activity.md) |
| A saved QIA drawing reopens with its balloon positions and measurements intact (hypothetical example) | [Requirements](docs/specs/qia-local-reopen-example/requirements.md) | [Design](docs/specs/qia-local-reopen-example/design.md) | [Tasks](docs/specs/qia-local-reopen-example/tasks.md) and [activity](docs/specs/qia-local-reopen-example/activity.md) |

Track issue status in the location chosen in [the workflow](WORKFLOW.md).
