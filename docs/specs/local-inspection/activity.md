# Local inspection activity

The working goal continues through the local inspection workflow, subsequent roadmap milestones, and their verification. The synthetic inspection plate fixture has two pages, including an embedded rotation and a nonzero CropBox origin.

## E1

- Task: T1
- Timestamp: 3 December 2026, 13:16 ICT (UTC+07:00)
- Candidate: Local `develop` at `95b642d` with the reviewed M1 core, deterministic `fixtures/synthetic/inspection-plate.pdf`, and no PDF.js dependency in the application manifest. Fixture SHA-256 `9655256aa680c0923915e59bf335bfb2991534dc42711d90cb569541ff55402f`.
- Environment: macOS arm64, Node 24.22.0, temporary PDF.js 6.5.438, PDF-LIB 1.17.1 and the canvas backend shipped as a PDF.js optional dependency.
- Procedure: Generate the fixture using `python3 scripts/generate-sample-drawing.py`. Check page media, crop and rotation with `pdfinfo -box -f 1 -l 2`. In a temporary dependency workspace, open both pages with PDF.js, render them with each cardinal rotation, and verify a painted rectangle edge at the viewport location for PDF point `(132, 200)`. Use PDF-LIB to write a synthetic marker at `(155, 200)` on page two, reload with PDF.js, and inspect its text transform and page box.
- Result: PENDING
- Observation: All eight scratch render checks passed. The scratch export retained the page-two CropBox `[12, 12, 600, 420]`, embedded 90-degree rotation, and marker coordinates. The automatic approval reviewer rejected adding PDF.js to the app manifest and lockfile without Dan's explicit approval. Browser integration and the first UI state decision remain pending.

## E2

- Task: T4
- Timestamp: 3 December 2026, 13:17 ICT (UTC+07:00)
- Candidate: Isolated library probe using the synthetic inspection plate and two synthetic rows. No change to the app manifest or lockfile.
- Environment: macOS arm64, Node 24.22.0, temporary ExcelJS 4.4.0 and fflate 0.8.3.
- Procedure: Write a workbook with two stable labels, one numeric reading, and one blank sample with `OPEN`. Read its XLSX back and assert those fields. Write a project ZIP containing a versioned JSON manifest and the original fixture PDF. Unzip it and compare the manifest values and exact PDF bytes.
- Result: PENDING
- Observation: Both artifact probes passed. The workbook read back the label, numeric measurement, blank cell, and `OPEN` status. The project ZIP read back the exact fixture bytes and manifest. ExcelJS's temporary install reported several deprecated transitive packages. Library selection and actual production export and project import remain open.

## E3

- Task: T1
- Timestamp: 3 December 2026, 13:20 ICT (UTC+07:00)
- Candidate: Local `develop` at `95b642d` with the reviewed M1 core and the new `scripts/verify-drawing-browser.mjs` browser acceptance check. It targets the existing local shell and uses the existing Playwright installation.
- Environment: macOS arm64, Node 24.22.0, headless Chromium from the host's Playwright installation, and the running local Vite server at `127.0.0.1:5173`.
- Procedure: From the repository root, run `QIA_PLAYWRIGHT_MODULE="$(npm root -g)/playwright/index.mjs" node scripts/verify-drawing-browser.mjs`. The check blocks external HTTP requests, opens the synthetic PDF through the file input, checks canvas pixels at a known fixture edge on both pages, rotates the cropped page, and attempts to open a corrupt PDF. Before implementing the viewer, run the check against the current shell to locate the first missing behavior.
- Result: FAIL
- Observation: Chromium navigated to the app and timed out on the `Open drawing PDF` control after five seconds. No viewer or later scenario could be checked on this candidate. The workspace manifest still has no PDF.js dependency and the first UI state decision is still pending. This is the baseline browser failure, before the viewer is implemented.

## E4

- Task: T1
- Timestamp: 3 December 2026, 13:23 ICT (UTC+07:00)
- Candidate: Local `develop` at `95b642d` with `apps/web/src/drawing/pdf-file.ts` and its six unit cases. The app manifest and lockfile match the previous candidate.
- Environment: macOS arm64, Node 24.22.0, pnpm 11.8.0, Vite 7.3.8, Vitest 5.1.2, and headless Chromium from the installed Playwright.
- Procedure: Run `corepack pnpm test --no-cache --no-fsModuleCache apps/web/test/pdf-file.test.ts` before adding the module and again afterward. In Chromium against the local dev server, import the module, pass a File containing the synthetic PDF, and transfer an ArrayBuffer copy to a real worker. Read the retained Blob again and compare every byte with the fixture. Also attempt to read a corrupt File and abort all external HTTP requests. Run full workspace tests, type-check, the production build to a fresh directory, template validation, and whitespace checks.
- Result: PENDING
- Observation: The initial focused run failed because the file reader was absent. The implemented boundary passed all six focused tests and the Chromium probe. It recognized the local PDF header, rejected invalid bytes, and retained the original PDF byte for byte after the worker detached its copy. No external requests occurred during the probe. All 492 application tests passed, along with type-check and build. The app still awaits the PDF.js dependency approval and viewer UI decision before the full T1 acceptance can be exercised.

## E5

- Task: T1
- Timestamp: 3 December 2026, 13:25 ICT (UTC+07:00)
- Candidate: Local `develop` at `95b642d` with the drawing load coordinator and its four focused tests. The app manifest and lockfile match the previous candidate.
- Environment: macOS arm64, Node 24.22.0, pnpm 11.8.0, Vite 7.3.8, Vitest 5.1.2, and the isolated Node PDF.js 6.5.438 probe.
- Procedure: Run `corepack pnpm test --no-cache --no-fsModuleCache apps/web/test/drawing-loader.test.ts` before adding the coordinator, then run the full workspace tests and type-check and build the web app in a fresh directory. In the isolated PDF.js workspace, open the synthetic plate through the coordinator, attempt to replace it with an incomplete PDF, and verify the original remains usable. Confirm that document disposal uses `PDFDocumentLoadingTask.destroy()` with this PDF.js version.
- Result: PENDING
- Observation: The focused tests first failed because the coordinator was absent. All four passed after implementation, confirming late result disposal, cancellation, failure, and source preservation. The real-parser probe opened the fixture, reported the incomplete replacement as failed, and still read page two of the original document with the expected CropBox, embedded rotation, and unchanged source bytes. All 496 application tests passed, along with type-check and build. Browser integration remains pending approval of PDF.js and the first UI state choice.

## E6

- Task: T4
- Timestamp: 3 December 2026, 13:30 ICT (UTC+07:00)
- Candidate: Local `develop` at `95b642d` with the existing working-tree core and synthetic plate from [E1](#e1).
- Environment: macOS arm64, Node 24.22.0, temporary PDF.js 6.5.438, PDF-LIB 1.17.1, and ExcelJS 4.4.0.
- Procedure: Bundle the current `packages/core/src/index.ts` into the temporary probe. Use the core to parse `25 +0.1 mm/-0.1`, calculate verdicts and limits, and position rows `5.1` and `5.2` at PDF points `(150, 210)` and `(306, 318)`. Open the generated workbook with ExcelJS and the annotated PDF with PDF.js. Match labels across the files, check the PDF text advance in viewport coordinates for all four orthogonal page rotations, and compare the workbook cells with the source inspection.
- Result: PENDING
- Observation: The workbook preserved numeric `0`, entered text `0.10` and `25.0`, a missing sample as a blank cell, row statuses `OK` and `OPEN`, and drawing status `OPEN`. The split callout yielded `MM` and limits `24.9` and `25.1`. Passing the core's `textAngle` directly to PDF-LIB produced upside-down text on the 90-degree page. Passing the embedded page rotation to PDF-LIB kept the labels upright at all four angles, with their PDF coordinates and CropBox preserved. This checks the export libraries and reviewed core together in isolation. App downloads and independent review remain pending.

## E7

- Task: T1
- Timestamp: 3 December 2026, 14:12 ICT (UTC+07:00)
- Candidate: Uncommitted `develop` at `95b642d` with the reviewed M1 core, the synthetic plate from [E1](#e1), browser viewer and an approved manifest and lockfile pin for `pdfjs-dist` 6.5.438.
- Environment: macOS arm64, Node 24.22.0, pnpm 11.8.0, Vite 7.3.8, and Playwright 1.65.1 with its headless Chromium.
- Procedure: Run the frozen workspace install, type-check, tests, and production build from the repository root. Serve the build with `corepack pnpm --filter @qia/web exec vite preview --host 127.0.0.1 --port 4197 --strictPort`. Run `QIA_APP_URL=http://127.0.0.1:4197/ QIA_PLAYWRIGHT_MODULE="$(npm root -g)/playwright/index.mjs" node scripts/verify-drawing-browser.mjs`. The browser script blocks every HTTP request after app startup. Verify template validation, documentation tests, and whitespace.
- Result: PASS
- Observation: Chromium opened both the bundled sample and the local file in a blob worker. Page navigation worked with keyboard and pointer. The cropped page drew at all four rotations and retained its visible position after an incomplete replacement failed. Reopening a valid file cleared the error. No browser page errors or post-startup HTTP requests occurred. The frozen install, type-check, all 496 application tests, build, template validation, 41 documentation tests, and whitespace check passed. The JavaScript grew from 222.61 kB to 1,960.82 kB (69.35 kB to 589.54 kB gzip), including the PDF.js API, worker, and sample. Vite emitted `third-party-licenses.md` and flagged the chunk size. Native canvas packages in the lockfile stayed outside the browser build. This check covers the synthetic viewer workflow in Chromium. Drawings that require supplemental PDF.js assets and the full M2 inspection workflow remain pending.

## E8

- Task: T2
- Timestamp: 3 December 2026, 14:45 ICT (UTC+07:00)
- Candidate: Uncommitted `develop` at `95b642d` with the initial manual ballooning UI and browser assertions. The production build emitted `index-0aDNOQqj.js`.
- Environment: macOS arm64, Node 24.22.0, pnpm 11.8.0, Playwright 1.65.1 and Chromium 159.0.8154.6.
- Procedure: Run `corepack pnpm build` from the repository root, serve `apps/web/dist` over loopback using Python's HTTP server, and run `node scripts/verify-drawing-browser.mjs` with `QIA_APP_URL` and `QIA_PLAYWRIGHT_MODULE` set.
- Result: FAIL
- Observation: The first run passed T1 and reached pointer placement. The T2 check timed out on the standalone `OPEN` text because it shared the status element with the explanation. The verifier exited 1. The follow-up put the status word in its own span and reran the scenario.

## E9

- Task: T2
- Timestamp: 3 December 2026, 14:46 ICT (UTC+07:00)
- Candidate: Uncommitted `develop` at `95b642d`. The integrated workspace, synthetic fixture and scripts have snapshot SHA-256 `ff4a1ee427a17d191fa648e28d7ab59981f049cca07be1eea8d4605af6f60ad5`. To identify the snapshot from the root, run `git ls-files -c -o --exclude-standard -- apps/web packages/core fixtures/synthetic scripts package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json | LC_ALL=C sort | xargs shasum -a 256 | shasum -a 256`. The production build emitted `index-CkQznWnb.js`.
- Environment: macOS arm64, Node 24.22.0, pnpm 11.8.0, Vite 7.3.8, Vitest 5.1.2, Python 3.14.7, Playwright 1.65.1, and headless Chromium 159.0.8154.6 at 1360×940 and 820×1050.
- Procedure: From the repository root run `corepack pnpm install --lockfile-only --offline`, then `corepack pnpm install --frozen-lockfile --offline --store-dir "$QIA_PNPM_STORE"`, `corepack pnpm typecheck`, `corepack pnpm test`, and `corepack pnpm build`. Set `QIA_PNPM_STORE` to the existing `storeDir` from `node_modules/.modules.yaml` with the `/v11` suffix removed. Serve the build with `python3 -m http.server 4198 --bind 127.0.0.1 --directory apps/web/dist`. Run `QIA_APP_URL=http://127.0.0.1:4198/ QIA_PLAYWRIGHT_MODULE="$(npm root -g)/playwright/index.mjs" node scripts/verify-drawing-browser.mjs`. Run `node --check scripts/verify-drawing-browser.mjs`, `python3 scripts/validate_template.py`, `python3 -m unittest discover -s tests -v`, and `git diff --check` from the root.
- Result: PASS
- Observation: All commands exited 0. The initial install attempt with the default store exited 1 due to the existing modules directory using a different store. The frozen install passed using that existing store. All 496 application tests and 41 documentation tests passed. T1 and T2 ran against the production build with real Chromium, PDF.js, and the synthetic fixture. Pointer and keyboard each created one stable row. Both balloons tracked marked PDF ink within 2 CSS pixels through all four rotations of the cropped page. Arrow keys moved focus between editable rows. The corrupt replacement preserved both labels and their readings, a declined valid replacement preserved the inspection, and an accepted replacement cleared it. Browser runtime errors and HTTP requests after startup were both zero. A separate Chromium check measured computed text contrast of 16.29:1 for `OPEN`, 7.12:1 for `OK` and `PASS`, and 7.54:1 for `NG` and `FAIL`. The one-sample table fit at desktop width and the tablet layout had no page-level horizontal overflow.

The template validator initially rejected the draft procedure's store-path placeholder. Using a shell variable and documenting its value resolved the failure.

| Acceptance check | Verdict | Observation |
| --- | --- | --- |
| [R2](requirements.md#r2) placement, linkage and rotation | PASS | Pointer and keyboard placed two markers on distinct PDF features. Each label appeared once in the drawing and once in the table through all rotations. Page navigation kept the drawing's rows and showed markers only on their own page. |
| [R2](requirements.md#r2) conservative limits and verdicts | PASS | With `25 ±0.1 mm` and one required sample, blank was `OPEN/OPEN`, `25.1` and `24.9` were `OK/PASS`, and `25.11` and `24.89` were `NG/FAIL`. Blank and unparseable tolerances and an unparseable nominal stayed `OPEN/OPEN`. Adding a second sample kept the row open until measured. |
| [R1](requirements.md#r1) regression and corrupt replacement | PASS | The T1 browser assertions passed. The new T2 check also kept the active rows, values and markers after the invalid open. |
| T2 offline inspection | PASS | The browser blocked every HTTP request after startup and recorded none attempted. |
| First-balloon timing target with a new user | PENDING | The automated fixture check exercised the flow. The PRD's user timing target still needs a timed user session. |

The browser now links the existing MIT `@qia/core` workspace package. No third-party dependency was added. The JavaScript build went from 1,960.82 kB (589.54 kB gzip) in [E7](#e7) to 1,976.23 kB (594.91 kB gzip). The existing large-chunk warning remains. The Codex writer ran the browser and reviewed the changed files. Inspection math and export implementations were outside this change.

T2 touched [PROJECT_STATE.md](../../../PROJECT_STATE.md), [SPEC.md](../../../SPEC.md), [apps/web/package.json](../../../apps/web/package.json), [drawing-workspace.tsx](../../../apps/web/src/drawing/drawing-workspace.tsx), [drawing.css](../../../apps/web/src/drawing/drawing.css), [inspection-table.tsx](../../../apps/web/src/drawing/inspection-table.tsx), [pdf-preview.ts](../../../apps/web/src/drawing/pdf-preview.ts), [pnpm-lock.yaml](../../../pnpm-lock.yaml), [verify-drawing-browser.mjs](../../../scripts/verify-drawing-browser.mjs), [activity.md](activity.md), [design.md](design.md), and [tasks.md](tasks.md). The verified M1 and T1 baseline and T2 remain in the same local working tree.

## E10

- Task: T3
- Timestamp: 3 December 2026, 14:59 ICT (UTC+07:00)
- Candidate: Uncommitted `develop` at `95b642d` with a workspace snapshot SHA-256 of `e5aa1dffcb71e46754bc6c75e9f08d885b2211cedf8f4df262c8756015088e44`, measured with the file-hash command from [E9](#e9). The production build emitted `index-C0LI-bo7.js`.
- Environment: macOS arm64, Node 24.22.0, pnpm 11.8.0, Python 3.14.7, Vite 7.3.8, Vitest 5.1.2, Playwright 1.65.1, and Chromium 159.0.8154.6 with two isolated persistent profiles.
- Procedure: From the repository root, use the existing store as in [E9](#e9) and run `corepack pnpm install --frozen-lockfile --offline --store-dir "$QIA_PNPM_STORE"`, `corepack pnpm typecheck`, `corepack pnpm test`, and `corepack pnpm build`. Run `QIA_PLAYWRIGHT_MODULE="$(npm root -g)/playwright/index.mjs" node scripts/verify-project-browser.mjs`. For T1 and T2 run `python3 -m http.server 4198 --bind 127.0.0.1 --directory apps/web/dist` and `QIA_APP_URL=http://127.0.0.1:4198/ QIA_PLAYWRIGHT_MODULE="$(npm root -g)/playwright/index.mjs" node scripts/verify-drawing-browser.mjs` in another shell. Run `node --check scripts/verify-project-browser.mjs`, `python3 scripts/validate_template.py`, `python3 -m unittest discover -s tests -v`, and `git diff --check`.
- Result: PASS
- Observation: All commands exited 0. All 507 application tests and 41 documentation tests passed. The Chromium project test primed the actual production shell in both profiles, stopped its loopback server and enabled offline mode before project actions. It used real IndexedDB and injected a transaction abort after the write request succeeded. The current edit remained and the committed snapshot stayed byte-for-byte equivalent to the prior save. The original Chromium context closed. A new launch on the same profile received its shell from the service worker with the server stopped and restored the save. The T1 and T2 regression also passed on the new build.

| Acceptance check | Verdict | Observation |
| --- | --- | --- |
| [R3](requirements.md#r3) atomic save and recovery | PASS | Success waited for the completed transaction. An injected abort kept the current `25.11` reading visible while retaining the last completed record. A later save in the relaunched profile committed the edited value. |
| [R3](requirements.md#r3) offline relaunch | PASS | The relaunched profile restored the exact drawing ID, two characteristic IDs and labels, saved page and rotation, anchor and target fractions, two sample columns, and original PDF bytes. Both markers matched their features within 2 CSS pixels and the rows showed `OK` and `OPEN`. |
| [R3](requirements.md#r3) portable project round trip | PASS | Download yielded `inspection-plate.qiproj`. ZIP readback matched both entries, exact original PDF bytes, and the IndexedDB manifest. An empty profile imported the archive offline and restored the same inspection. Browser storage changed only after explicit save. |
| [R3](requirements.md#r3) invalid projects | PASS | A non-ZIP, unsupported version, page reference outside the drawing, and archive containing an incomplete PDF each left the active inspection and committed snapshot available. Unit cases also checked invalid coordinates, sample indices, duplicate labels and IDs, and unsupported ZIP entries. |
| T3 offline operations | PASS | No runtime page errors or HTTP requests during project operations. Initial shell installation in each profile used loopback and preceded the stopped-server check. |

T3 added [fflate 0.8.3](https://github.com/101arrowz/fflate/blob/master/package.json), MIT, with no runtime dependencies. Vite included its notice. The total JavaScript build grew from 1,976.23 kB (594.91 kB gzip) in [E9](#e9) to 1,996.24 kB (603.57 kB gzip), including the new UI and ZIP code. The separate offline worker was 1.48 kB. The original large-chunk warning appeared again.

The Codex writer ran and checked the local candidate. Independent review of the portable download is pending before integration. T3 changes are in the [workspace](../../../apps/web/src/drawing/drawing-workspace.tsx), [project codec](../../../apps/web/src/drawing/inspection-project.ts), [IndexedDB adapter](../../../apps/web/src/drawing/inspection-storage.ts), [offline worker](../../../apps/web/offline-worker.js), [codec tests](../../../apps/web/test/inspection-project.test.ts), and [production browser check](../../../scripts/verify-project-browser.mjs), with wiring in the web manifest, lockfile, entry point, Vite config, stylesheet, and inspection table.

## E11

- Task: T4
- Timestamp: 3 December 2026, 15:47 ICT (UTC+07:00)
- Candidate: Uncommitted `develop` at `95b642d`, snapshot SHA-256 `4900e51b6b2c6a411cc08982ec09624db19d9f14f9beb9b764eadb8c5b3f86ef`. Run `git ls-files -c -o --exclude-standard -- apps/web packages/core packages/export fixtures/synthetic scripts package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json | LC_ALL=C sort | xargs shasum -a 256 | shasum -a 256` from the root. Production build asset `index-OXSEtZXf.js`.
- Environment: macOS arm64, Node 24.22.0, pnpm 11.8.0, Playwright 1.65.1, headless Chromium 159.0.8154.6, Node PDF.js 6.5.438, Python 3.14.7, and LibreOffice Calc 26.8.0.3.
- Procedure: Build with `corepack pnpm build`. From the root run `QIA_PLAYWRIGHT_MODULE="$(npm root -g)/playwright/index.mjs" node scripts/verify-project-browser.mjs`. The script downloads through Chromium, opens the PDF with PDF.js and reads XLSX ZIP checksums and Open XML cells with Python. For the separate Calc check, copy the two-page workbook from Playwright's download before the profile closes. Run `soffice --headless --convert-to csv --outdir "$QIA_DESKTOP_PROBE" "$QIA_DESKTOP_PROBE/offline-inspection.xlsx"` with a temporary LibreOffice user profile and compare the resulting rows with the synthetic source.
- Result: PASS
- Observation: The browser build, readback and Calc check exited 0. The PDF contained both numbered badges on the cropped page without moving the source page or changing the embedded rotation. The four-page generated fixture covered embedded rotations from 0 through 270 degrees, differing page sizes, nonzero origins, partial CropBox overlap, a separate leader target and a corner anchor. PDF.js confirmed readable labels, retained source text and bounds, and rendered visible balloon and leader ink. Chromium announced one open characteristic before the main downloads. Python verified both XLSX rows, limits `24.9` to `25.1` and `79.9` to `80.1`, literal `25.10` and `80.00`, a blank sample, and `OK`, `OPEN`, and `NG` row verdicts with `OPEN` and `FAIL` drawing verdicts. The second fixture preserved sample `0`, a leading-zero label and `=1+2` as text. Calc opened the main XLSX and preserved both rows and verdicts. Cancelling a delayed PDF read and injecting a read failure yielded no download, preserved the active and saved inspection, and allowed a successful retry. A later workbook reflected an unsaved edit while the persisted snapshot stayed unchanged.

The provisional dependencies are [pdf-lib 1.17.1](https://github.com/Hopding/pdf-lib/tree/v1.17.1) and [write-excel-file 4.1.1](https://www.npmjs.com/package/write-excel-file/v/4.1.1), both MIT. Their reported unpacked package sizes are 19.46 MB and 1.81 MB, respectively. The workbook writer reuses `fflate` 0.8.3. PDF-LIB adds `@pdf-lib/standard-fonts` and `@pdf-lib/upng` (MIT), `tslib` (0BSD), and [pako 1.0.11](https://github.com/nodeca/pako/blob/1.0.11/package.json) (MIT AND Zlib). Vite emits its third-party license list. The candidate added 498.76 kB minified and 194.61 kB gzipped to the JavaScript build since T3, reaching 2,495.00 kB and 798.18 kB. The existing large-chunk warning persists. Dan's approval for the transitive Zlib license and the required independent export review are pending.

## E12

- Task: T5
- Timestamp: 3 December 2026, 15:47 ICT (UTC+07:00)
- Candidate: Uncommitted `develop` at `95b642d`, snapshot `4900e51b6b2c` and production build from [E11](#e11).
- Environment: macOS arm64, Node 24.22.0, pnpm 11.8.0, Vite 7.3.8, Vitest 5.1.2, Python 3.14.7, Playwright 1.65.1, and Chromium 159.0.8154.6 with isolated persistent profiles.
- Procedure: From the root run `corepack pnpm install --frozen-lockfile --offline --store-dir "$QIA_PNPM_STORE"` using the store from [E9](#e9), then `corepack pnpm typecheck`, `corepack pnpm test`, `corepack pnpm build`, and `QIA_PLAYWRIGHT_MODULE="$(npm root -g)/playwright/index.mjs" node scripts/verify-project-browser.mjs`. For T1 and T2 serve `apps/web/dist` with `python3 -m http.server 4198 --bind 127.0.0.1 --directory apps/web/dist` and run `QIA_APP_URL=http://127.0.0.1:4198/ QIA_PLAYWRIGHT_MODULE="$(npm root -g)/playwright/index.mjs" node scripts/verify-drawing-browser.mjs`. Run `node --check` on the two export-verification scripts, `python3 scripts/validate_template.py`, `python3 -m unittest discover -s tests -v`, and `git diff --check`.
- Result: PASS
- Observation: The writer ran the production browser workflows. After Chromium primed the app shell on loopback, the test stopped the server and put the browsers offline before opening the drawing. It placed balloons, edited readings, saved, downloaded the portable project, proved transaction rollback, closed Chromium, and launched the same profile with the server still stopped. The shell loaded from the service worker and IndexedDB restored the saved inspection. Chromium downloaded both independently parsed reports offline and imported the portable file in the fresh profile. The browser context observed zero HTTP requests during project operations and zero page errors. The T1 and T2 regression, frozen install, type-check, 507 application tests, build, template validation, 41 documentation tests, and whitespace checks all passed. Timing a new user to first balloon and first export remains pending. Independent review remains pending for the portable project and report exports.

T4 and T5 touched the [web manifest](../../../apps/web/package.json), [workspace UI](../../../apps/web/src/drawing/drawing-workspace.tsx), [workspace stylesheet](../../../apps/web/src/drawing/drawing.css), [export manifest](../../../packages/export/package.json), [export compiler config](../../../packages/export/tsconfig.json), [PDF exporter](../../../packages/export/src/pdf/index.ts), [XLSX exporter](../../../packages/export/src/xlsx/index.ts), [lockfile](../../../pnpm-lock.yaml), [browser check](../../../scripts/verify-project-browser.mjs), [artifact assertions](../../../scripts/verify-inspection-artifacts.mjs), [local design](design.md), [tasks](tasks.md), [activity](activity.md), [roadmap](../../../SPEC.md), and [project state](../../../PROJECT_STATE.md).

## E13

- Task: T4
- Timestamp: 3 December 2026, 15:50 ICT (UTC+07:00)
- Candidate: Uncommitted `develop` at `95b642d`, snapshot SHA-256 `c949ee33eee2692ce65bf84d4a8867a26af4dbe0b362073d2cc22ab4c1ab785a`, measured with the command from [E11](#e11). The production build emitted `index-Bb_Ojta3.js`.
- Environment: macOS arm64, Node 24.22.0, pnpm 11.8.0, Vite 7.3.8, Playwright 1.65.1, Chromium 159.0.8154.6, PDF.js 6.5.438, and Python 3.14.7.
- Procedure: Pin `@cantoo/pdf-lib` 2.11.1 in `packages/export`, update the PDF exporter and fixture generator imports, and run `corepack pnpm install --store-dir "$QIA_PNPM_STORE"` using the store from [E9](#e9). Run the frozen offline install, type-check and build. Inspect `pnpm-lock.yaml` and `apps/web/dist/third-party-licenses.md`. Run `QIA_PLAYWRIGHT_MODULE="$(npm root -g)/playwright/index.mjs" node scripts/verify-project-browser.mjs` from the root.
- Result: PASS
- Observation: The build and production browser check exited 0. PDF.js read back labels, source text, visible page boxes, all four rotations, balloon ink and the offset leader. Workbook cells and verdicts matched the same inputs. Export cancellation and retry passed. The [Cantoo fork](https://github.com/cantoo-scribe/pdf-lib) uses the existing MIT `fflate` 0.8.3. The lockfile dropped `pako`, `@pdf-lib/upng`, and `@pdf-lib/standard-fonts`. The browser license list reports `@cantoo/pdf-lib`, `culori` 4.0.2, `node-html-better-parser` 1.5.9 and `html-entities` 2.6.0 as MIT, with `tslib` 2.9.1 under 0BSD. The package reports 26.30 MB unpacked. The production JavaScript reached 2,636.40 kB and 868.08 kB gzipped, an increase of 141.40 kB minified and 69.90 kB gzipped since [E11](#e11). Vite retained its large-chunk warning. The candidate's dependencies fit the project license list. Independent review is pending.

## E14

- Task: T5
- Timestamp: 3 December 2026, 15:50 ICT (UTC+07:00)
- Candidate: Uncommitted `develop` at `95b642d`, snapshot `c949ee33eee2` from [E13](#e13).
- Environment: Same tools as [E13](#e13), plus Vitest 5.1.2.
- Procedure: Repeat the install, type-check, test, build, both production browser checks, documentation checks and whitespace checks from [E12](#e12) on the new lockfile and app build.
- Result: PASS
- Observation: The frozen install, type-check, 507 application tests, build, both production Chromium checks, template validation, 41 documentation tests and whitespace checks exited 0. The offline browser test stopped the server before opening the synthetic fixture, saved and reopened the inspection after relaunch, downloaded both verified reports, and imported the portable project in a fresh profile. The browser context recorded zero HTTP requests during project operations and zero page errors. The required second review and the new-user timing checks are pending.

## E15

- Task: T4
- Timestamp: 3 December 2026, 15:53 ICT (UTC+07:00)
- Candidate: Production browser workbook from [E13](#e13), snapshot `c949ee33eee2`.
- Environment: Microsoft Excel 16.89.1 for Mac and Chromium 159.0.8154.6.
- Procedure: Run the production browser check and copy `inspection-plate-inspection.xlsx` from the offline download before the Chromium profile closes. Open the file locally in Microsoft Excel and inspect the workbook grid, row statuses, sample formatting and blank sample. Close without editing.
- Result: PASS
- Observation: Excel opened the `Inspection` sheet in Ready mode without a repair prompt. The drawing verdict was `OPEN` with one open characteristic. Excel displayed both balloon labels, the numeric limits, `25.10`, `24.9`, `80.00`, the blank second sample for balloon 2, and row verdicts `OK` and `OPEN`.

## E16

- Task: T3
- Timestamp: 3 December 2026, 15:54 ICT (UTC+07:00)
- Candidate: Uncommitted `develop` at `95b642d`, snapshot `c949ee33eee2` and build `index-Bb_Ojta3.js` from [E13](#e13).
- Environment: Independent Codex reviewer using Node 24.22.0 and production Chromium 159.0.8154.6 on macOS arm64.
- Procedure: Independently verify the candidate digest and run `QIA_PLAYWRIGHT_MODULE="$(npm root -g)/playwright/index.mjs" node scripts/verify-project-browser.mjs`. Repeat the import with a synthetic stored manifest containing one accidental byte change and its original ZIP checksum. Observe the import result, the current inspection and the saved IndexedDB record.
- Result: FAIL
- Observation: The normal workflow passed. The damaged archive was accepted and replaced the current inspection, yielding a different reading and drawing verdict. The last committed IndexedDB record remained intact. The reviewer identified a missing CRC-32 check for stored entries. R3 and the review gate failed. Scoped PDF and workbook readback and offline request checks passed.

## E17

- Task: T3
- Timestamp: 3 December 2026, 15:56 ICT (UTC+07:00)
- Candidate: Uncommitted `develop` at `95b642d`, snapshot SHA-256 `38cc37ae174af8a44dfa49d2f54a3104cd6fe1456c7408f7a250f50648114527`. The production asset was `index-eRL_cOI2.js`.
- Environment: Same workspace and Chromium environment as [E14](#e14).
- Procedure: Run `corepack pnpm test apps/web/test/inspection-project.test.ts` with the new damaged-entry regressions against the original importer. Add checksum verification and run the frozen offline install, type-check, full tests, build and both production browser checks from [E12](#e12). The browser imports a valid archive before attempting a damaged copy.
- Result: PASS
- Observation: Before the fix both new tests failed because decoding accepted the damaged bytes. After the fix all 509 application tests passed, including separate corrupt manifest and PDF cases. Chromium rejected the damaged archive with a checksum error, kept the active readings and verdict, and retained the exact saved snapshot. Valid V1 archives still round-tripped with their original records and drawing bytes. Both production Chromium checks passed with zero project HTTP requests. The writer changed only [inspection-project.ts](../../../apps/web/src/drawing/inspection-project.ts), [inspection-project.test.ts](../../../apps/web/test/inspection-project.test.ts), and [verify-project-browser.mjs](../../../scripts/verify-project-browser.mjs) for the checksum fix.

## E18

- Task: T3
- Timestamp: 3 December 2026, 15:57 ICT (UTC+07:00)
- Candidate: Uncommitted `develop` at `95b642d`, snapshot `38cc37ae174a` and build `index-eRL_cOI2.js` from [E17](#e17).
- Environment: Independent Codex reviewer, macOS arm64, Node 24.22.0, Python 3.14.7, Vitest 5.1.2, and Chromium 159.0.8154.6.
- Procedure: Verify the digest and production asset. Run `corepack pnpm exec vitest run --no-cache --no-fsModuleCache apps/web/test/inspection-project.test.ts` and `QIA_PLAYWRIGHT_MODULE="$(npm root -g)/playwright/index.mjs" node scripts/verify-project-browser.mjs`. Use Python `zipfile` with `ZIP_STORED` to independently generate a valid V1 archive with reversed entry order and a ZIP comment, then import that archive in the same Chromium workflow. Review the ZIP directory bounds and the CRC calculation.
- Result: PASS
- Observation: The 13 focused cases and both Chromium runs exited 0. The previously accepted damage now reports a checksum error and leaves the active fields, markers, verdict, and IndexedDB save intact. The independent archive imported successfully. The V1 writer continues to emit the same two stored entries and valid checksums. The independent reviewer confirmed R3, closed the finding from [E16](#e16), and made no repository edits.

## E19

- Task: T4
- Timestamp: 3 December 2026, 15:57 ICT (UTC+07:00)
- Candidate: Uncommitted `develop` at `95b642d`, snapshot `38cc37ae174a` from [E17](#e17).
- Environment: Independent Codex reviewer using production Chromium 159.0.8154.6, Node PDF.js and Python. The desktop workbook check is in [E15](#e15).
- Procedure: Run `QIA_PLAYWRIGHT_MODULE="$(npm root -g)/playwright/index.mjs" node scripts/verify-project-browser.mjs`. Check the PDF source, visible bounds, marker position, label angle and leader. Check workbook rows, blank samples, numeric limits, visible open count, cancellation and retry. Verify the generated third-party license list for the build.
- Result: PASS
- Observation: The independent production check exited 0 and passed R4. PDF.js and Python read both reports from real downloads, including all four rotations, retained source geometry, zero and text samples, and open rows. The browser showed the open count, recovered from a failed export and suppressed a cancelled download. The independent reviewer cleared the export review gate. The 11 bundled dependencies still report MIT, Apache-2.0 or 0BSD. Production JavaScript was 2,637.37 kB and 868.54 kB gzipped.

## E20

- Task: T5
- Timestamp: 3 December 2026, 15:57 ICT (UTC+07:00)
- Candidate: Uncommitted `develop` at `95b642d`, snapshot `38cc37ae174a` from [E17](#e17).
- Environment: Codex writer and independent Codex reviewer, Node 24.22.0, pnpm 11.8.0, Vitest 5.1.2, Python 3.14.7, and Chromium 159.0.8154.6.
- Procedure: Run the frozen offline install, type-check, test, build, T1 and T2 production regression, the full production Chromium workflow, documentation validation, documentation tests and whitespace checks from [E12](#e12). Compare the offline run and its request log with the independent results in [E18](#e18) and [E19](#e19).
- Result: PASS
- Observation: All required commands exited 0. The writer and independent reviewer verified the production workflow with zero project HTTP requests. The workspace passed 509 application tests, 41 documentation tests, both production Chromium checks, and PDF and XLSX artifact readback. R1 and R2 passed the drawing regression. R3 and R4 passed [E18](#e18) and [E19](#e19). R5 and the second-review gate passed. The PRD's new-user timing measures still need a user session.

## E21

- Task: T5
- Timestamp: 3 December 2026, 16:10 ICT (UTC+07:00)
- Candidate: Uncommitted `develop` at `95b642d`, snapshot `38cc37ae174a`, production asset `index-eRL_cOI2.js`.
- Environment: macOS arm64, Node 24.22.0, pnpm 11.8.0, fresh headless Chromium 159.0.8154.6 at 1360 × 940 CSS pixels for the rehearsal.
- Procedure: From the repository root run `corepack pnpm build`. For the human session, serve the production build with `python3 -m http.server 4199 --bind 127.0.0.1 --directory apps/web/dist` and open `http://127.0.0.1:4199/` in a fresh browser profile. Give a practicing quality engineer who has never used QIA the synthetic PDF and the task below. Start the stopwatch when the participant is given the task and told to begin in the ready app. Record elapsed time at file selection, the first correctly placed balloon with its matching row, and completion of each download. Let the participant work without coaching. If they need a hint, record its wording and when it was given and keep the clock running. Verify both files after timing ends.
- Result: PENDING
- Observation: The build and a scripted rehearsal exited 0. Playwright opened the PDF through the file picker, placed two balloons, entered the readings, and downloaded both reports. Node PDF.js and Python verified that the PDF preserved both drawing pages and showed both balloons on page 1, and that the workbook contained the two matching rows, `OK` readings and drawing `PASS`. At this viewport the drawing moved 70 CSS pixels down after the first balloon when the export controls appeared. Watch for a pause or misplaced second click in the user session. Neither human timing measure has an observed result.

**Participant task**

> Use the supplied PDF to prepare a first-article inspection report for the 25.00 mm and 80.00 mm dimensions on page 1. Number both features on the drawing, enter the tolerances shown on the PDF, and enter one reading for each feature. The 25.00 mm feature measured 25.05 mm. The 80.00 mm feature measured 79.95 mm. Download the marked-up PDF and the Excel report.

**Session record**

| Measure | Calculation and threshold | Observed |
| --- | --- | --- |
| First balloon | First correctly placed balloon and matching row minus confirmation of file selection. At most 60 seconds. | PENDING |
| Both exports | Later completed download minus session start. At most 15 minutes, with both files opening and matching the two features and readings. | PENDING |

Record the candidate, date and environment, whether the participant met the eligibility criteria, elapsed time at each event, and any stalls or assistance. Use an anonymous participant label. Score each target separately and label any completion that required assistance.

## E22

- Task: T5
- Timestamp: 3 December 2026, 16:22 ICT (UTC+07:00)
- Candidate: `develop` at `28fbbc4`, snapshot `38cc37ae174a`, production asset `index-eRL_cOI2.js`. The code and fixture digest match [E21](#e21).
- Environment: Local macOS arm64, headed Playwright Chromium in a fresh browser context at 1360 × 940 CSS pixels, production assets served on loopback.
- Procedure: Open the ready app with the E21 task and eligibility confirmation. Start timing only when the participant selects Begin. Capture PDF selection, matching balloon and row appearances, and completed downloads. Ask for facilitator notes after both downloads. Close the temporary browser and server if nobody begins during the four-minute ready window.
- Result: PENDING
- Observation: The ready window opened, and the facilitator received the fixture path and start instructions. The observer ended with `participant did not begin`. It recorded no participant, timing events, or downloads. Both PRD timing measures are pending.

## E23

- Task: T5
- Timestamp: 3 December 2026, 16:24 ICT (UTC+07:00) at start
- Candidate: `develop` at `28fbbc4`, snapshot `38cc37ae174a`, production asset `index-eRL_cOI2.js`.
- Environment: Local macOS arm64, fresh headed Chromium 159.0.8154.6 at 1360 × 940 CSS pixels, production assets served on loopback.
- Procedure: Reopen the [E22](#e22) timed window. Supply the local fixture folder in the task brief. Capture events until both expected reports download or the browser closes.
- Result: PENDING
- Observation: The participant selected Begin and checked the eligibility box. The observer captured six balloon and row placements, two on page 1 and four on page 2. The first captured placement appeared 35.45 seconds after Begin. The observer captured no PDF selection event, so that elapsed time cannot score the upload-to-first-balloon target. The browser closed after the last placement at 106.33 seconds. The observer captured neither expected report and received no facilitator notes, so it could not verify both downloads. Whether this was the intended timed attempt or a setup check is awaiting facilitator confirmation.
