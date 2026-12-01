# Reuse and porting map from QC Assistant

Source: QC Assistant `v0.9.5` (`e22fb30`). Paths below are relative to that repository. The rationale for each row is in the [review](qc-assistant-review.md).

**Method.** Port pure logic together with its verification script, as one slice per row. Convert the script to a Vitest suite first and watch it pass against the ported code. Do not copy a file and fix it later. Strip every private reference before the first commit that contains ported code ([strip list](../open-source-hygiene.md#strip-list)). Provenance rule: each ported file starts with a one-line comment naming the source path and commit, and the PR records which tests moved with it.

All logic ports to TypeScript in `packages/core` unless the row says otherwise. See [architecture](../architecture/overview.md).

## Wave 1: trust core (M1)

| Slice | Source | Target | Tests that must move with it |
| --- | --- | --- | --- |
| Limits and status | `src/lib/exporters.js`: `parseNumber`, `getLimits`, `getDualLimits`, `getStatus`, `overallStatus`, `overallProjectStatus` | `packages/core/src/inspection/` | `scripts/verify-inspection-math.mjs` |
| Dimension and tolerance parsing | `src/lib/utils.js`: `parseDimension`, `getDimensionCaptureError`; `src/lib/dimensionExtractor.js` | `packages/core/src/parsing/` | `verify-unit-parsing.mjs`, `verify-text-capture.mjs` (parsing part) |
| Unit conversion and dual dimensions | `src/lib/utils.js`: `MM_PER_INCH`, `convertLinearValue`, `convertToleranceString`, `isDualDimensionConsistent`, `parseAngleToDecimal`, `formatDecimalToDms` | `packages/core/src/units/` | `verify-unit-parsing.mjs`, `verify-drawing-units.mjs`, `verify-shared-drawing-units.mjs` |
| Repeated dimensions | `src/lib/occurrences.js` | `packages/core/src/occurrences/` | `verify-repeated-dimensions.mjs` |
| Batch sample entry | `src/lib/utils.js`: `parseClipboardGrid`, `computePastedSampleUpdates`, `computeAutoFillSampleUpdates` | `packages/core/src/samples/` | `verify-batch-samples.mjs` |
| Balloon geometry | `src/lib/exporters.js`: `mapRelativeCoordinatesToPdf`, `getLeaderGeometry`; `src/lib/utils.js`: `rotateNormalizedPoint`, `rotateCharacteristicCoordinates`, `getLeaderLine`, `getDefaultBalloonPosition`, `clamp` | `packages/core/src/balloons/` | `verify-drawing-rotation.mjs` |
| Characteristic shape | `createCharacteristic` in `src/App.jsx` (lines ~140 to 163), `src/lib/constants.js` | `packages/core/src/model/` (typed, versioned) | covered by the suites above |

## Wave 2: exports

M2 delivers a single ballooned PDF and a basic workbook. M3 adds AS9102 forms, customer template mapping, and batch exports.

| Slice | Source | Target | Tests |
| --- | --- | --- | --- |
| Ballooned PDF (single in M2, batch in M3) | `src/lib/exporters.js`: `generateBalloonedPdf`, `exportBalloonedPdf`, batch variants | `packages/export/src/pdf/` | `verify-pdf-export.mjs`, `verify-batch-pdf-export.mjs` |
| Basic workbook (M2), AS9102 forms 1 to 3 and batch rollup (M3) | `src/lib/exporters.js`: `buildAs9102Form1/2`, `buildInspectionWorkbook`, `buildBatchInspectionWorkbook` | `packages/export/src/xlsx/` (rewrite layout declaratively) | `verify-excel-export.mjs`, `verify-batch-excel-export.mjs` |
| Customer FAI template (M3) | `src/lib/faiTemplate.js` | `packages/export/src/template/` | `verify-fai-template.mjs`. Replace the source supplier name with a synthetic one. |

Gate for M3 template work: compare SheetJS CE and ExcelJS by opening, filling, and re-saving a synthetic customer-style workbook with merged cells, formulas, and styling. Record the result as an ADR.

## Wave 3: capture assistance

| Slice | Source | Target | Tests |
| --- | --- | --- | --- |
| Text-item geometry and nearest-dimension search | `src/lib/utils.js`: `mapTextItem`, `getAxisAlignedBounds`, `findNearestTextDimension`, `findDimensionAtPoint`, `findTextItemAtPoint`, `normalizeRect` | `packages/core/src/capture/` | `verify-text-capture.mjs` |
| OCR preprocessing | `src/lib/ocrPreprocessing.js`, `cropCanvasArea` | `packages/capture-ocr/` (browser only) | `verify-ocr-preprocessing.mjs` |
| Auto-balloon candidates | `src/lib/autoBalloon.js` | `packages/core/src/autoballoon/` | add tests (none dedicated today) |

## Local persistence (M2)

Use QC Assistant's `src/lib/projectStore.js` as design input. Build a new local database with a schema version and add project file import and export. Keep the source size limits as starting points (25 drawings, 25 MB large PDF, 500 MB project warning).

## Wave 4: ecosystem and optional cloud (M5)

| Slice | Source (idea only) | Notes |
| --- | --- | --- |
| Quote Intelligence exchange | [Ecosystem integration notes](../ecosystem-integration.md) | Agree on versioned file schemas for inspection plan import and result export. |
| Cloud schema | `supabase/migrations/*` | Re-decide the sharing model, then write fresh migrations. Reusable ideas: RLS helper functions, server-side balloon number allocation, private storage bucket keyed by project path. |
| Supplier assignments | `docs/supplier-sharing-implementation.md` | Treat as requirements input. Not started upstream. |
| Invite function | `supabase/functions/invite-vendor` | Defer. |

## Do not port

| Item | Reason |
| --- | --- |
| `src/App.jsx`, `src/components/panels.jsx`, `widgets.jsx` | Rewrite into feature modules. Reuse interaction design only. |
| `src/styles.css` | Re-derive tokens. |
| `src/lib/sampleData.js` and `docs/assets/sample-drawing.pdf` | Generate a new synthetic sample from scratch (see `scripts/generate-sample-drawing.mjs` for the method). |
| `docs/USER_GUIDE.md`, `public/guide/*`, `docs/assets/screenshots/*`, `public/logo-*.svg` | QC Assistant branding and screenshots. |
| `supabase/seed.sql` | References sample companies. Write a new fixture. |
| `.claude/`, `.kilo/`, `.superdesign/`, `.code-review-graph/`, `.vercel/`, `supabase/.temp/`, `.env*` | Tooling state and secrets. |
| `AGENTS.md`, `WORKFLOW.md`, `CODEX.md`, `SHORTCUTS.md`, `docs/delivery/*` | Replaced by this repository's starter docs. |

## Licensing of the ported code

QC Assistant is private and has no license file. Dan confirmed ownership of the code on 1 December 2026. Apply the strip list before porting, and confirm permission for any material covered by third-party rights before copying it. See [project decisions](../../PROJECT_STATE.md#open-decisions).
