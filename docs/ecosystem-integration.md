# Ecosystem integration notes

How Quality Intelligence relates to the other UMP products. Reviewed against `ump-quote-intelligence` (UQI) at its `develop` checkout on 1 December 2026, read-only. Nothing here has been agreed with the UQI repository. These are proposals.

## Position in the ecosystem

| Product | Job | Stack today | Owner of data |
| --- | --- | --- | --- |
| Quote Intelligence (UQI) | Turn a customer RFQ into a defensible quote and track the order | Python standard-library server, SQLite, modular JS client, Tauri desktop ingest, moving to Supabase | UQI |
| QIA, Quality Intelligence Assistant (this repo) | Turn a drawing and measurements into a ballooned PDF and an FAI workbook | Planned: TypeScript, React, local-first, optional Supabase | This product |
| Earlier RFQ Intelligence | Design input to UQI | n/a | n/a |

UQI's README today says "QC Assistant is a separate product." That stays true for the standalone product. When QIA replaces QC Assistant, UQI's README line should be updated to name it. That edit belongs in the UQI repository and has not been made.

## Principles

1. **Loose coupling first.** Each product works alone. Integration is by exchanged files and documented contracts before any live API.
2. **Each product owns its data.** Quality never writes into UQI's database, and the reverse.
3. **Same words for the same things.** Drawing number, revision, part, characteristic, tolerance, and unit mean the same in both products.
4. **Local processing stays local.** UQI's data-policy classes (`ai_off`, `zero_retention_ai`, `standard_ai`) are respected if any exchange crosses a hosted boundary.

## Shared concepts

| Concept | UQI | QIA | Alignment |
| --- | --- | --- | --- |
| Part and drawing revision | `part_revision`, "Drawing rev" is the controlling revision | `metadata.drawingNo`, `metadata.rev` | Use the same field names and revision rule in the exchange file. |
| Critical tolerances | Spec checklist includes critical tolerances with optional 2D/3D pins (file, page, region) | Characteristic with tolerance and balloon coordinates | A UQI pin and a QIA balloon can reference one `source` locator. |
| Units | Quote and order currency, mm and inch in specs | `unitSystem` per drawing, dual dimensioning | Share the unit vocabulary. |
| Source evidence | Immutable file versions with hash and locator | Original PDF bytes embedded in the project file | Record a SHA-256 of the PDF so both sides prove they mean the same file. |
| Orders and lots | PO lines, delivery lots (Phase 3) | Not modeled | Possible link: an FAI package refers to a PO line and lot by reference only. |

## Proposed exchange contracts

Both are files. Neither needs the products to run at the same time.

**1. Inspection plan in (UQI to Quality).** A JSON document that carries: part number, drawing revision, drawing file hash, quantity, material, finish, and a list of requirements. Each requirement has an optional locator (file, page, region), text, nominal, tolerance, unit, and criticality. Quality imports it as unplaced characteristics, so the inspector balloons them and enters measurements. The aim: no retyping of the drawing callouts that the estimator already captured.

**2. Inspection result out (Quality to UQI).** A JSON document with the project summary, overall status (`PASS`, `OPEN`, `FAIL`), per-characteristic status and counts, and the paths of the exported PDF and workbook. UQI can attach it to a PO line. Phase 3 "actual vs estimated" tracking could use NG counts and inspection time later.

Both schemas are to be drafted as versioned JSON Schema in this repository after Dan approves the direction. Do not build a live API until the file exchange has been used on a real job.

## Staging

| Stage | What | Gate |
| --- | --- | --- |
| 0 | Standalone QIA, no integration | M2 local product |
| 1 | Inspection plan import from a UQI-shaped JSON file (hand-made fixture) | Schema agreed with UQI owner |
| 2 | Inspection result export that UQI can attach to an order | UQI Phase 3 order lots exist |
| 3 | Shared sign-in and organization model, if both go hosted on Supabase | Cloud decisions in both products |

## Branding and naming

The product is **UMP Quality Intelligence Assistant**, short name **QIA** (confirmed by Dan Tong, 1 December 2026). QIA replaces the private QC Assistant app (`QCA`). Quote Intelligence is **UQI**. Keep the two codes distinct in docs, issue titles, and package names, and never abbreviate QIA as UQI.

## Not in scope for integration

Shared databases, single sign-on, shared UI component library, and AI features are all deferred until after the standalone product and the file exchange have proven themselves.
