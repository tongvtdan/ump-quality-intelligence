# Feature index and roadmap

Add an entry when a change needs a technical decision and several dependent tasks. Keep a small fix's outcome, reproduction, and acceptance in the request or issue. Each feature folder follows the [bundle format](docs/specs/README.md).

## Roadmap

Product scope is in the [PRD](PRD.md). Porting waves are in the [reuse map](docs/reference/reuse-map.md). Status values are Not started, In progress, and Done.

| Milestone | Outcome | Depends on | Status |
| --- | --- | --- | --- |
| M0 Foundation | Documentation, MIT license, QIA short name, workspace, CI, and synthetic fixtures | Approved [stack](docs/architecture/overview.md#stack) | Done. Hosted [application CI](https://github.com/tongvtdan/ump-quality-intelligence/actions/runs/46839236013) and [template validation](https://github.com/tongvtdan/ump-quality-intelligence/actions/runs/46839236001) passed on draft PR #4 at `95b642d`. |
| M1 Trust core | Ported and tested limits, status, parsing, units, occurrences, balloon geometry, sample entry (wave 1) | M0 workspace | Done for the [independently verified local candidate](docs/specs/trust-core-port/activity.md#e33) |
| M2 Local product | PDF viewer, manual ballooning, characteristics table, measurements, local save and project file, ballooned PDF and basic workbook | M1 | Done for the [independently verified local candidate](docs/specs/local-inspection/activity.md#e20). The PRD's new-user timing measures still need a user session. |
| M3 Customer fidelity | AS9102 forms 1 to 3, customer template mapping, batch export, spreadsheet-library spike (wave 2) | M2 | Not started |
| M4 Capture assist | Text capture, OCR with self-hosted assets, auto-balloon candidates with review (wave 3) | M2 | Not started |
| M5 Ecosystem and cloud | Inspection plan import and result export with Quote Intelligence, optional Supabase sync and supplier sharing (wave 4) | M3, schemas agreed with Quote Intelligence | Not started |

The completed bundle is [local inspection](docs/specs/local-inspection/requirements.md) (M2).

## Feature bundles

| Outcome | Accepted behavior | Technical design | Work and evidence |
| --- | --- | --- | --- |
| Remaining M1 slices (units, parsing, occurrences, samples, balloon geometry, model) are ported with their tests and conservative status behavior | [Requirements](docs/specs/trust-core-port/requirements.md) | [Design](docs/specs/trust-core-port/design.md) | [Tasks](docs/specs/trust-core-port/tasks.md) and [activity](docs/specs/trust-core-port/activity.md) |
| Complete a local drawing inspection and export its PDF and workbook | [Requirements](docs/specs/local-inspection/requirements.md) | [Design](docs/specs/local-inspection/design.md) | [Tasks](docs/specs/local-inspection/tasks.md) and [activity](docs/specs/local-inspection/activity.md) |
| A saved QIA drawing reopens with its balloon positions and measurements intact (hypothetical example) | [Requirements](docs/specs/qia-local-reopen-example/requirements.md) | [Design](docs/specs/qia-local-reopen-example/design.md) | [Tasks](docs/specs/qia-local-reopen-example/tasks.md) and [activity](docs/specs/qia-local-reopen-example/activity.md) |

Track issue status in the location chosen in [the workflow](WORKFLOW.md).
