# Open-source hygiene

Audit of what must be settled or removed before this repository, or any code ported from QC Assistant, goes public. The source baseline is QC Assistant `v0.9.5` at `e22fb30`. The original dependency audit used installed package metadata. Re-verify licenses at release against the dependencies QIA actually ships.

## License

**MIT**, chosen by Dan Tong on 1 December 2026 ([LICENSE](../LICENSE), copyright 2026 Dan Tong) and recorded in the workspace manifests. Include third-party license and applicable NOTICE texts for distributed dependencies.

The trademark stance for "UMP" and the QIA name is open.

## Dependency licenses

### QIA workspace

Direct dependencies below use the unpacked file sizes measured on macOS arm64. The production shell build emits 223 kB of JavaScript (69 kB gzipped). Only React, React DOM, and their runtime dependencies contribute to that bundle.

| Package | Version | License | Use | Unpacked size |
| --- | --- | --- | --- | --- |
| `react` | 19.3.1 | MIT | Browser runtime | 179 kB |
| `react-dom` | 19.3.1 | MIT | Browser runtime | 8.07 MB |
| `@types/react` | 19.3.3 | MIT | Type-checking | 408 kB |
| `@types/react-dom` | 19.3.0 | MIT | Type-checking | 33 kB |
| `typescript` | 7.0.2 | Apache-2.0 | Type-checking | 2.50 MB plus native binary |
| `vite` | 7.3.8 | MIT | Development and builds | 2.25 MB |
| `vitest` | 5.1.2 | MIT | Tests | 2.91 MB |

The 41 packages installed on macOS arm64 use MIT, ISC, BSD-3-Clause, or Apache-2.0. Vite 7 avoids the required MPL-2.0 CSS dependency introduced in Vite 8. Review the full lockfile, including other platform variants, for release.

### QC Assistant reference

Direct dependencies from the source baseline:

| Package | Version | License | Used for | Notes |
| --- | --- | --- | --- | --- |
| `pdf-lib` | 1.17.1 | MIT | Burn balloons into the exported PDF | Unmaintained since 2021. Works, but plan for a fallback. |
| `pdfjs-dist` | 4.10.38 | Apache-2.0 | PDF render and text extraction | Ship its `NOTICE` text if bundled. |
| `tesseract.js` | 7.0.0 | Apache-2.0 | OCR | Language data is separate (see below). |
| `xlsx` (SheetJS CE) | 0.18.5 | Apache-2.0 | Excel read and write | Stale on the npm registry. Newer builds come from the vendor CDN, not npm. Published advisories on prototype pollution and ReDoS affect versions before 0.19.3 and 0.20.2, so verify against the current advisories. Community edition does not preserve all cell styling on write. |
| `exceljs` | not used today | MIT | Candidate replacement for template fill | Spike required. |
| `@supabase/supabase-js` | 2.110.8 | MIT | Optional cloud sync | Dev and cloud path only. |
| `react`, `react-dom` | 19.2.7 | MIT | UI | |
| `react-router-dom` | 7.18.1 | MIT | Routing | |
| `vite`, `@vitejs/plugin-react` | 6.4.3, 5.2.0 | MIT | Build | Dev only. |
| `lucide-react` | 0.468.0 | ISC | Icons | |
| `playwright` | 1.61.1 | Apache-2.0 | Screenshots and browser checks | Dev only. |

No GPL, AGPL, or other copyleft package was found among the direct dependencies in the source baseline. Before release run a license scan over the QIA lockfile and attach the result to the release record.

Action items:

1. Pick the spreadsheet library by spike result, not by default (see [reuse map, wave 2](reference/reuse-map.md#wave-2-exports)).
2. Generate `THIRD_PARTY_NOTICES.md` from the lockfile in CI.
3. Add Dependabot or equivalent. Pin pdf.js and keep its worker file versions in step.

## Data that must not leave the device

Drawings stay local by default in QIA. The QC Assistant audit identified these network paths to address in the rewrite.

| Behavior | Fix |
| --- | --- |
| `createWorker("eng")` in `src/App.jsx` loads the Tesseract worker, core, and `eng.traineddata` from a public CDN at runtime | Self-host the worker, core, and language data. Check the language data license (the `tessdata_fast` models are Apache-2.0) and include it in the notices. |
| Any web font from a CDN | Bundle fonts locally and record their licenses (Inter is OFL-1.1). |
| Supabase calls when signed out | Local mode must make zero network requests. Add a test that fails on any outbound request in local mode. |

## Strip list

The source audit identified the material below. Keep the source values, identifiers, and assets out of this repository.

| Item | Where in QC Assistant | Action |
| --- | --- | --- |
| Supabase project reference and a full function URL | tracked `.claude/settings.json` (curl allow-rules), tracked `supabase/.temp/*` (`project-ref`, `pooler-url`, `linked-project.json`) | Never copy. QIA's `.gitignore` already excludes `supabase/.temp/` and `.claude/settings.local.json`. |
| Local file paths and the username | tracked `.claude/settings.json` | Never copy `.claude/settings.json`. |
| `.env.local` | working tree, ignored by git | Never copy. It was not read during this review. |
| Internal organization, repository, issue, and project links | `WORKFLOW.md`, `AGENTS.md`, and implementation notes | Use QIA links only where a matching QIA resource exists. Remove old issue references from ported design docs. |
| Source supplier name in a test fixture | `scripts/verify-fai-template.mjs` | Use a synthetic supplier name. |
| Vercel project metadata | `.vercel/project.json` (ignored) | Never copy. |
| Screenshots, guide images, and logo files | `docs/assets/screenshots/*`, `public/guide/*`, `public/logo-*.svg` | Do not port. Recreate from synthetic data with new branding. |
| `docs/assets/sample-drawing.pdf` | tracked | Generated by `scripts/generate-sample-drawing.mjs`, so likely synthetic. Do not port. Regenerate, and confirm the generator contains no real part data. |
| Agent tooling directories | `.kilo/`, `.superdesign/`, `.code-review-graph/`, `.claude/` | Do not copy. |
| Source drawings and spreadsheets | The baseline tracks one sample PDF and zero Excel files | QIA's `.gitignore` excludes PDF and Excel files outside `fixtures/synthetic/`. Generate new fixtures and review their contents before committing. |

The QC Assistant Git history stays in its source repository. The original QIA setup commits contained private source labels. Use the sanitized `main` history for publication and scan the exact candidate before release.

## Fixtures policy

- Every fixture drawing, workbook, or template in this repo is synthetic and says so in its filename or a sibling README.
- Real customer drawings, real FAI templates, and real measurement data never go in the repository, issues, or CI logs.
- Test files that need a realistic template use a generated workbook with the same structure (merged cells, formulas, styles), created by a script that is itself committed.

## Release checklist (open source)

1. MIT `LICENSE` committed (done). SPDX in manifests (pending first package).
2. Strip list verified clean with a secret scan over the working tree and full history.
3. `THIRD_PARTY_NOTICES.md` generated.
4. Local-mode network test passing.
5. Security contact in [SECURITY.md](../SECURITY.md) (done).
6. Conduct contact in [CODE_OF_CONDUCT.md](../CODE_OF_CONDUCT.md) (done).
7. Trademark and naming decision recorded (see [open decisions](../PROJECT_STATE.md#open-decisions)).
