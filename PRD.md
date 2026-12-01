# PRD: UMP Quality Intelligence Assistant (QIA)

Drafted 1 December 2026 by Claude for Dan Tong, from the QC Assistant PRD (`v1`, 22 June 2026) and its shipped `v0.9.5` behavior. Status: **draft for owner review**. Short name: **QIA**, confirmed by Dan Tong on 1 December 2026.

## 1. Summary

QIA is an open-source, local-first tool for quality engineers and small manufacturers. It takes an engineering drawing PDF to a ballooned drawing and a submittable first article inspection (FAI) package: numbered balloons, a characteristics table with correct limits, sample measurements with automatic status, a ballooned PDF, and an Excel workbook in AS9102 layout or the customer's own template.

It is a fresh rewrite of QC Assistant, which reached `v0.9.5` as a private app. It keeps the proven logic and drops the single-file architecture, private references, and runtime network calls. It joins the UMP ecosystem next to Quote Intelligence.

It is not a QMS. It does not try to be 1Factory.

## 2. Contacts

| Name | Role |
| --- | --- |
| Dan Tong | Owner and product decision-maker |
| Open-source contributors | Code, fixtures, translations, domain review |
| Reviewers (target) | At least one practicing quality engineer who checks real FAI output |

## 3. Background

QC Assistant proved the workflow: upload, balloon, capture, measure, export. Its remaining problems are structural:

- Two files hold most of the UI and state (about 6,200 lines). Change is slow and risky.
- The privacy promise is weakened by runtime CDN fetches for OCR assets.
- The spreadsheet library choice limits customer-template fidelity.
- Tests are a chain of ad hoc scripts.
- The repository points at a private organization and has no license. QIA is MIT licensed.

Competitors, as of the original PRD: Balloonist (fast auto-ballooning, browser privacy, about $30 to $39 per user per month) and 1Factory (full quality platform). Neither is open source or local-first by default.

**Wedge.** A local-first, no-login FAI artifact builder that small shops and suppliers can trust, inspect, and extend, because the math and export code are open.

## 4. Objectives

| Objective | Measure |
| --- | --- |
| Trust | Inspection math passes table-driven tests for bilateral, unilateral, `MAX`, `MIN`, note, visual, empty-sample, and null-nominal cases, plus dual-dimension and angle cases. |
| Speed | A new user exports a first ballooned PDF and workbook within 15 minutes. First balloon within 60 seconds of upload. |
| Fidelity | The workbook opens in Excel without repair and fills at least three representative customer-style templates without breaking formulas, merges, or styles. |
| Privacy | Local mode makes zero network requests (enforced by a test). |
| Adoption | Public repository with working install, documented contribution path, and synthetic sample data. |
| Ecosystem | Can import an inspection plan from, and export a result to, Quote Intelligence by file. |

## 5. Users and segments

**Primary.** Quality engineers at small and mid-size precision manufacturers who currently balloon in Acrobat and retype into Excel.

**Secondary.** Suppliers and manufacturing engineers who need a clean one-off package, and UMP users who want the quote-to-inspection handoff.

**Not targeted yet.** Enterprises needing CAPA, audit workflows, role-based permissions, multi-year retention, or automatic CMM import.

## 6. Value proposition

- No login, no upload: drawings stay on the device.
- Limits and pass/fail you can verify, because the code is open and tested.
- One-to-one mapping between balloon numbers and report rows.
- Exports in the formats customers actually accept, including their own templates.
- Free to inspect, run, and extend.

## 7. Scope

### 7.1 Milestones

| Milestone | Outcome |
| --- | --- |
| **M0 Foundation** | Repository, docs, MIT license, TypeScript workspace, CI, synthetic fixtures. |
| **M1 Trust core** | Ported and tested inspection math, parsing, units, occurrences, balloon geometry, sample entry. |
| **M2 Local product** | PDF viewer, manual ballooning, characteristics table, measurements, local save and project file, ballooned PDF and basic workbook export. |
| **M3 Customer fidelity** | AS9102 forms, customer template mapping, batch export, template spike resolved. |
| **M4 Capture assist** | Text capture, OCR with self-hosted assets, auto-balloon candidates with review. |
| **M5 Ecosystem and cloud** | Inspection plan import and result export with Quote Intelligence. Optional cloud sync and supplier sharing. |

Details and status are in [SPEC.md](SPEC.md).

### 7.2 Requirements carried from QC Assistant (acceptance examples)

- `25` with tolerance `0.13` gives USL `25.13` and LSL `24.87`.
- `3 MAX` gives USL `3` and no LSL. `0.5 MIN` gives LSL `0.5` and no USL.
- A row with no samples is `OPEN`. Any out-of-limit sample is `NG`. All in-limit samples are `OK`.
- `note` and `visual` rows are `OK` only when every required sample is explicitly `OK`.
- Project status is `FAIL` if any row is `NG`, else `OPEN` if any row is `OPEN`, else `PASS`.
- `3X Ø10 ±0.1` expands to linked occurrences `5.1`, `5.2`, `5.3`.
- Balloons store `0..1` fractions and land on the same feature after export at any rotation and page size.
- Dual dimensions (`MM [IN]`) and angles in degrees-minutes-seconds parse and convert correctly.

### 7.3 Non-goals for the first public release

Accounts as a requirement, mandatory cloud storage, collaboration, drawing revision management, full automatic ballooning, CMM import, gage calibration, supplier portals, QMS workflows, AI extraction without human confirmation.

## 8. Principles that govern decisions

1. Trust beats features. Math and export correctness come first.
2. Local by default, cloud only when the user asks.
3. Conservative status: unknown is `OPEN`.
4. Smallest verifiable slice. Push back on scope that does not improve trust, fidelity, or time to first report.
5. Open by default: synthetic fixtures, documented decisions, no private references.

## 9. Assumptions and risks

| Assumption or risk | Mitigation |
| --- | --- |
| Small manufacturers will adopt a local-first open tool if exports are clean | Test with real FAI reviewers early (M2) |
| A single spreadsheet library can meet template fidelity | Spike at the start of M3, record an ADR |
| OCR in the browser is good enough for selected regions | Keep it assistive and manual-confirm |
| Porting copies private data by accident | Follow the [strip list](docs/open-source-hygiene.md#strip-list) and scan before each release |
| "UQI" (Quote Intelligence) could be confused with QIA | Always write QIA for this product. Never abbreviate it as UQI. |
| Maintainer capacity | Keep scope small, document architecture, label good first issues |

## 10. Open questions

See the [architecture](docs/architecture/overview.md) for the approved stack and [project state](PROJECT_STATE.md#open-decisions) for the project file format, hosting and support model, and first article inspection reviewers.
