# QC Assistant review: keep, rewrite, drop

Reviewed 1 December 2026 from a read-only checkout of QC Assistant `v0.9.5` (`e22fb30`, 132 commits, one author). This is the input to the [reuse map](reuse-map.md). Nothing in the source repository was modified.

## What QC Assistant is

A browser-only React 19 + Vite 6 app. A quality engineer uploads a drawing PDF, places numbered balloons with leader lines, captures text from the PDF or by OCR, fills a characteristics table, records sample measurements, and exports a ballooned PDF plus an Excel FAI workbook (AS9102 Rev C forms 1 to 3, or the customer's own `.xlsx` template). Projects live in IndexedDB with no login. Supabase cloud sharing (organizations, projects, vendor shares, RLS, an invite Edge Function) is opt-in and was being extended toward per-drawing supplier assignments (planned, not built).

Size: about 11,400 lines of source. `src/App.jsx` (3,561 lines) and `src/components/panels.jsx` (2,625 lines) hold most UI and state. `src/lib/` holds the logic. The package test command invokes 14 of the 17 tracked `scripts/verify-*.mjs` scripts.

## Verdict by area

| Area | Size | Verdict | Why |
| --- | --- | --- | --- |
| Inspection math: `getLimits`, `getDualLimits`, `getStatus`, `overallStatus` (`lib/exporters.js`) | ~170 lines | **Keep (port)** | Pure, conservative, covered by `verify-inspection-math.mjs`. This is the trust core. Port with its tests first. |
| Dimension and unit parsing: `parseDimension`, `convertLinearValue`, `convertToleranceString`, DMS angle parsing, dual-dimension consistency (`lib/utils.js`, `lib/dimensionExtractor.js`) | ~700 lines | **Keep (port, split)** | Domain value. `utils.js` mixes parsing with DOM and canvas helpers, so split the pure parsing out when porting. |
| Repeated-dimension occurrences, `3X Ø10` to `5.1..5.N` (`lib/occurrences.js`) | 97 lines | **Keep (port)** | Pure and tested. Cloud compatibility guard (`assertCloudCompatible`) needs a decision before porting. |
| Balloon geometry: `mapRelativeCoordinatesToPdf`, `getLeaderGeometry`, rotation helpers | ~150 lines | **Keep (port)** | Pure coordinate math, normalized `0..1` fractions. Tested by the rotation and PDF export suites. |
| Clipboard grid paste and batch sample fill (`parseClipboardGrid`, `computePastedSampleUpdates`, `computeAutoFillSampleUpdates`) | ~120 lines | **Keep (port)** | Pure, tested. |
| FAI template engine (`lib/faiTemplate.js`): normalize, inspect workbook, validate mapping, fill | 528 lines | **Keep (port), with a spike** | Core differentiator. Depends on SheetJS CE, which does not preserve cell styling on write. Spike ExcelJS before locking the library ([hygiene note](../open-source-hygiene.md#dependency-licenses)). |
| AS9102 workbook builders (forms 1 to 3, batch rollup) in `lib/exporters.js` | ~650 lines | **Keep (port), then rewrite the layout code** | Row and column contracts are valuable. The imperative sheet-building code should be rewritten around a declarative layout. |
| PDF export with burned-in balloons (`generateBalloonedPdf`, batch export) | ~190 lines | **Keep (port)** | Works. Needs the same visual checks on rotated and multi-page sheets. |
| Auto-balloon candidates (`lib/autoBalloon.js`) | 262 lines | **Keep (port, later)** | Review-first candidate flow is sound. Schedule in M4 capture assist. |
| OCR preprocessing (`lib/ocrPreprocessing.js`) | 388 lines | **Keep (port, later)** | Pure image math. Language data must be self-hosted ([hygiene note](../open-source-hygiene.md#data-that-must-not-leave-the-device)). |
| Local persistence (`lib/projectStore.js`, IndexedDB `qca_projects_v1`) | 249 lines | **Rewrite** | Idea is right (local, no login). New storage key and a versioned schema with migrations. Add project file export/import so work can leave the browser. |
| `src/App.jsx` central state | 3,561 lines | **Rewrite** | One file owns routes, state, and drawing-to-table handlers. Split into feature modules around a tested core. The "flat state" rule was a solo-speed choice, not a goal. |
| `src/components/panels.jsx` | 2,625 lines | **Rewrite** | Same reason. Reuse the interaction designs and copy, not the file. |
| Styles and tokens (`styles.css`, `DESIGN.md`) | | **Rewrite** | Keep the principles (dense, engineering-native, status color discipline). Re-derive tokens for the UMP family. |
| Supabase schema (13 migrations: organizations, projects, shares, drawings, characteristics, measurements, RLS helpers, balloon allocator, storage bucket) | 13 files | **Rewrite, port ideas** | The table shape and RLS helper pattern are useful. The company/vendor org model and `pending_invites` flow were mid-redesign toward per-drawing supplier assignments. Re-decide the sharing model first, then write fresh migrations. |
| `supabase/functions/invite-vendor` | 1 function | **Defer** | Only needed once cloud sharing exists. |
| Planned supplier-assignment design (`docs/supplier-sharing-implementation.md`) | design only | **Keep as input** | Good decisions (access belongs to the invited person, email-link auth, submit locks content, buyer pause/accept). Revisit after the local product is solid. |
| `scripts/verify-*.mjs` | 17 scripts | **Keep (port), convert to Vitest** | They encode the acceptance cases. Convert, do not discard. Browser ones (`responsive`, `repeated-dimensions-browser`, screenshots) move to Playwright later. |
| Auth screens, onboarding, `RequireAuth`, `AuthContext` | ~320 lines | **Defer** | Not needed for local mode. Rebuild when cloud sync is scoped. |
| Process docs (`AGENTS.md`, `WORKFLOW.md`, `SHORTCUTS.md`, `CODEX.md`, `docs/delivery/*`) | | **Already replaced** | The new repo carries the shared UMP starter versions. Reuse only the product rules (see below). |
| `docs/USER_GUIDE.md`, `public/guide/*`, `docs/assets/screenshots/*` | 385 lines + 32 images | **Drop from the new repo** | They describe QC Assistant. Write a fresh guide when there is a UI. |
| `.claude/settings.json`, `.kilo/`, `.superdesign/`, `.code-review-graph/`, `.vercel/`, `supabase/.temp/` | | **Drop** | Local tooling state. Some tracked files hold machine paths and a project reference ([details](../open-source-hygiene.md#strip-list)). |

## Product rules worth carrying over

These come from QC Assistant's `AGENTS.md` and PRD and are restated in this repo's [PRD](../../PRD.md) and [AGENTS.md](../../AGENTS.md).

1. Conservative status: if limits are missing or cannot be parsed, status is `OPEN`, never `OK`.
2. The default workflow works fully offline with no login. Cloud is opt-in per project.
3. Inspection math stays pure and deterministic, with no DOM or React imports.
4. Balloons store normalized `0..1` coordinates and map faithfully to PDF points at any rotation.
5. Every change to math, export, or balloon positioning is verified against edge cases.
6. Push back on scope that does not improve trust, export fidelity, or time to first report.

## Known weaknesses to fix, not copy

- State and UI are concentrated in two very large files, which makes safe change slow.
- `npm` `xlsx@0.18.5` is a stale registry release of SheetJS CE with published security advisories, and it drops cell styling on write.
- Tesseract.js fetches language data from a CDN at runtime by default, which contradicts the offline and privacy claim.
- Tests are ad hoc Node scripts chained in one `npm test` line. A failure in an early script hides the rest.
- Process docs reference an internal GitHub org and project that the open-source repo must not point to.
- No `LICENSE` file, no contribution or security docs.
