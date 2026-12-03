# Local inspection design

| Requirement | Mechanism and owner |
| --- | --- |
| [R1](requirements.md#r1) | A browser PDF loader and canvas renderer under `apps/web/src` use locally bundled PDF.js assets. A new file replaces the active drawing only after a successful open. |
| [R2](requirements.md#r2) | The drawing workspace follows the [UI guide](../../../DESIGN.md). Store anchor and target fractions with the characteristic and use the shared model, geometry, parsing, and status from `@qia/core`. |
| [R3](requirements.md#r3) | IndexedDB atomically commits the last explicitly saved project. A versioned `.qiproj` carries the same manifest and original PDF between browsers. The app shell caches its built assets for offline startup after the first connected load. |
| [R4](requirements.md#r4) | `@qia/export` uses core geometry for the ballooned PDF and core limits and verdicts for the basic workbook. The customer-template library decision belongs to M3. |
| [R5](requirements.md#r5) | Bundle all rendering resources and test the production build with network monitoring and an external-request deny rule. |

The workspace owns the active document and the page view. The core owns normalized coordinate transforms and status. Rendering consumes a view rotation without changing the stored reference. Save persists one completed inspection snapshot. Export reads the same snapshot shape and maps balloons using the PDF page box.

T1 uses component-local React state for the active drawing, page, rotation, and load feedback. The loader retains the original PDF bytes and renders a candidate's first page before replacing the active drawing. PDF.js runs in a worker created from the built app bytes. The synthetic sample is embedded in the app bundle, so opening either source takes no HTTP requests after app startup.

The browser dependency is `pdfjs-dist` 6.5.438 (Apache-2.0). Vite generates `third-party-licenses.md` in the distribution. The bundle includes the PDF.js API and worker. Optional Node canvas binaries, external CMaps, font packs, and image-decoder resources are outside the browser bundle. Drawings that require those resources still need coverage. See [E7](activity.md#e7) for the measured bundle impact.

T2 keeps one core characteristic per balloon. Placement uses a pointer or a keyboard cursor and the effective PDF view rotation, including the embedded page rotation. The core converts the position to unrotated CropBox fractions. Drawing the same row on the current page projects those fractions back into the view. At placement the balloon center and target share the selected point. Row IDs and labels are assigned in drawing order. The table starts with one sample per characteristic. Adding a sample updates the required count across the drawing. Removing a populated sample or replacing an inspection with another valid drawing requires confirmation. A corrupt replacement leaves the loaded drawing, placement, and readings available. The table reads limits and verdicts from the core. See [E9](activity.md#e9).

T3 uses one IndexedDB record for the manifest and the original PDF Blob. Save reports success after the transaction completes. A cancelled write keeps the previous saved record and the current edits. The inspector can reopen the last save, download a portable project or import one without implicitly changing the browser's save. A replacement is validated, rendered to its recorded view and confirmed before the workspace switches to it.

The `.qiproj` V1 format is a ZIP with two stored entries, `manifest.json` and `drawing.pdf`. The manifest carries the format version, drawing ID and filename, selected page, view rotation, required sample count, and core characteristic rows. Both storage boundaries validate version, IDs, unique labels, sample indices and normalized points. File import also checks both entries against the ZIP directory's CRC-32 values before parsing the manifest. The renderer verifies the referenced PDF and page bounds before the project replaces current work. V1 supports up to 1,000 sample columns. See the [checksum regression](activity.md#e17).

The production service worker caches the built app shell on a secure origin such as HTTPS or loopback. A later launch can start offline using the cached shell and reopen the browser snapshot. The shell cache holds built assets only. The IndexedDB snapshot and downloaded archive hold inspection data. The ZIP dependency is `fflate` 0.8.3 (MIT). See [E10](activity.md#e10) for artifact verification and measured size impact.

T4 exports the current inspection, including edits since the last save. Both downloads show the number of open characteristics before export and include every row. Download failure or cancellation preserves the active inspection and the browser save.

The PDF exporter keeps source page content, dimensions, and embedded rotation. It maps anchors and leader endpoints to the visible CropBox and MediaBox intersection. It uses the embedded rotation for the PDF text angle so labels read upright. A badge at a page edge can move inward for readability, with a leader back to the target. Labels use standard PDF Helvetica Bold and its character encoding. The exporter uses `@cantoo/pdf-lib`. See the [production artifact and dependency checks](activity.md#e13).

The workbook has one `Inspection` sheet. It records the drawing filename, overall verdict, open count, stable labels, page numbers, requirements, computed limits, all sample columns, and row verdicts. It preserves numeric zeros and entered strings such as `25.10`, and writes a missing sample as a blank. The reports have stable inspection content. The XLSX archive also carries ZIP timestamps.

The preceding M1 reviews gate feature acceptance. App acceptance requires browser evidence through the production UI, including pointer and keyboard actions, invalid inputs, and PDF and workbook readback. The [offline workflow check](activity.md#e14) stops the server before inspection starts and exports from the saved project after a cold browser relaunch. Changes to inspection math and export are subject to the [repository review workflow](../../../WORKFLOW.md).
