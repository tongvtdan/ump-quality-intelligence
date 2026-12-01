# Architecture overview (proposed)

Status: **proposed**, not decided. No code exists yet. Each decision below becomes an ADR in `docs/adr/` when Dan accepts it or a spike settles it. Starting recommendation, with the alternatives that were considered.

## Principles

1. **Local first.** The default session needs no account and makes no network request. Cloud sync is opt-in per project.
2. **Trust core is pure.** Inspection math, parsing, unit conversion, and balloon geometry live in a package with no DOM, React, or network imports, and a test for every branch.
3. **Exports are deterministic.** The same project data yields the same PDF and workbook, verified by tests that read the output back.
4. **Conservative by default.** Missing or unparseable limits give `OPEN`, never `OK`.
5. **Own your data format.** A versioned project file that can be saved, opened, diffed, and exchanged with other UMP tools.

## Proposed stack

| Layer | Choice | Alternatives considered | Decision state |
| --- | --- | --- | --- |
| Language | TypeScript, strict | Plain JS as in QC Assistant | Recommended. The characteristic model is the contract. Types protect it. |
| Package manager and layout | pnpm workspace monorepo | Single package | Recommended. Enforces the pure-core boundary. |
| UI | React 19 + Vite | Svelte, vanilla | Recommended for continuity with ported interaction code. Open to change. |
| State | Feature-scoped stores around the core | One flat `App.jsx` state | Rewrite. Choose the library in the first UI ADR. |
| Tests | Vitest for core and export, Playwright for browser flows | Ad hoc Node scripts | Recommended. |
| PDF render and text | `pdfjs-dist` (Apache-2.0) | | Keep. |
| PDF export | `pdf-lib` (MIT), with a fallback plan | | Keep, review maintenance risk. |
| Spreadsheet | Decide by spike: SheetJS CE or ExcelJS | | **Open.** Spike on template fidelity. |
| OCR | `tesseract.js`, self-hosted assets | | Keep, later milestone. |
| Local storage | IndexedDB, plus project file export and import | | Rewrite. |
| Cloud (optional) | Supabase: Postgres with RLS, Auth, Storage | | Defer. Sharing model to be re-decided. |
| Desktop wrapper | None initially. Tauri possible later | | Defer. UQI already uses Tauri for its desktop client. |

## Package boundaries

```text
packages/
  core/          # pure TypeScript: model, inspection math, parsing, units,
                 # occurrences, balloon geometry, sample entry. No DOM.
  export/        # PDF burn-in, AS9102 workbook, customer template fill
  capture-ocr/   # browser-only OCR and image preprocessing
  project-file/  # versioned project schema, migrations, import/export
  cloud/         # optional Supabase adapter (later)
apps/
  web/           # React app: viewer, balloon canvas, table, export dialogs
fixtures/
  synthetic/     # generated drawings, workbooks, templates. No real data.
```

Dependency rule: `apps/web` may import everything. `export` and `capture-ocr` may import `core`. `core` imports nothing from the repo. `cloud` is the only package that may talk to the network, and it is loaded lazily only when a project is shared.

## Data model sketch

```text
Project ──< Drawing ──< Characteristic ──< Measurement (sample slot)
   │           │              │
   │           │              └─ balloon {page, x, y, targetX, targetY}  (0..1 fractions)
   │           └─ metadata {drawingNo, rev, supplier, description, unitSystem}
   └─ optional faiTemplate {workbook bytes, cell mapping}
```

Characteristic fields carried from QC Assistant: `balloonNo`, `groupId`, `quantity`, `occurrenceIndex`, `instancesExpanded`, `page`, balloon and target coordinates, `type` (`dimension`, `gdt`, `note`, `visual`), `unit`, `nominal`, `tolerance`, `method`, `notes`, `dual`, `samples`. New: a `schemaVersion` on the project file, and an optional `source` locator (file, page, region) so a balloon can reference the same evidence that a Quote Intelligence spec pin references ([ecosystem notes](../ecosystem-integration.md)).

## Local persistence

- IndexedDB database with its own name and a schema version. Migrations run on open.
- Project file: a single `.qiproj` (zip of JSON plus the original PDF bytes) is the proposed format. Exporting and importing it is the escape hatch from browser storage limits and the exchange format between machines.
- Size guidance carried over: warn above 25 MB per PDF and 500 MB per project.

## Optional cloud sync

Entered only by explicitly sharing a project. Requirements, to be settled before any schema is written:

- Who owns a project, and how are suppliers added? QC Assistant's planned model was per-drawing supplier assignments, access tied to the invited person, email-link sign-in, submit locks content, buyer pauses and accepts.
- Row-level security policies enforced in the database, never only in the UI.
- Private storage for drawings. No public buckets.
- A local copy always remains after upload.

## Testing and quality gates

- Every core function has table-driven tests built from the cases in `docs/specs`.
- Export tests open the produced PDF and XLSX and assert on content, not on file size.
- A local-mode test fails on any outbound network request.
- CI runs lint, type-check, unit tests, and a build. Browser flows run in Playwright.

## Open architecture decisions

| Decision | Needed before | Owner |
| --- | --- | --- |
| Spreadsheet template library by spike | M3 customer template work | Dan, with spike evidence |
| TypeScript monorepo layout | first code | Dan |
| Project file format (`.qiproj`) | persistence work | Dan |
| UI state approach | first UI slice | Dan |
| Cloud sharing model | any cloud work | Dan |
