# Local inspection workflow

Outcome: open a drawing PDF, mark and measure its characteristics, save the inspection locally, and export a ballooned PDF and a basic inspection workbook. This bundle implements M2 in the [roadmap](../../../SPEC.md) and [PRD](../../../PRD.md).

## R1

Behavior: the inspector opens a local PDF or the synthetic drawing and can move between pages and rotate the displayed sheet. A failed open reports the problem and preserves the current work.

Acceptance: open the two-page synthetic drawing, navigate to its rotated, cropped page, and load a corrupt PDF. Both valid pages render and the corrupt file leaves the active inspection intact.

## R2

Behavior: placed balloons correspond one-to-one with characteristics. Edit requirements and samples and show limits and row and drawing verdicts using the trust core.

Acceptance: place balloons using a pointer and keyboard, add a metric requirement and readings at and outside the limit, and confirm consistent labels, `OPEN` for missing information, and `OK` and `NG` verdicts. Rotating the page preserves the feature under each balloon.

## R3

Behavior: save the PDF and inspection in browser storage and reopen with stable IDs, normalized placement, and readings. An explicit portable project file carries versioned data and the PDF. A failed save preserves the last completed snapshot.

Acceptance: save, close, and reopen offline with two different balloon positions and sample verdicts. Export a project file and import it into a fresh profile. An invalid file or a failed write leaves the current inspection available.

## R4

Behavior: export a ballooned PDF and a basic workbook using the same stable labels and sample values. Make unfinished characteristics visible before download.

Acceptance: open both exported files independently and verify their labels and measurements against the drawing and table. Exercise a rotated and cropped page and a drawing with an open row.

## R5

Behavior: the local workflow uses no sign-in and sends no drawing or inspection data over the network. Rendering, save and export work after loading the local application assets.

Acceptance: run the first-inspection workflow in the browser with outbound requests blocked. Check that opening, saving, reopening and exporting generate no external requests.

Customer workbook templates, AS9102 forms, assistive capture and OCR, ecosystem exchange, and optional cloud belong to the subsequent roadmap milestones.

Continue with [design](design.md), [tasks](tasks.md), and [activity](activity.md).
