# UI and interaction guide

Status: direction only. No interface exists yet, and tokens are not chosen. This guide records what carries over from QC Assistant and what is still open. Technical architecture for a feature belongs in its [feature bundle](docs/specs/README.md).

| Decision | Project reference |
| --- | --- |
| Primary screen and user action | The drawing workspace: a PDF canvas with balloons beside a characteristics table, then an export step. First action is uploading a drawing. Routes and component paths are decided when the first UI slice starts (planned under `apps/web`). |
| Components and design tokens | None yet. Rule carried over: define colors, type, and spacing once as CSS custom properties and reference them as `var(--token)`. Never inline raw values. QC Assistant's palette (red balloons, blue focus, neutral canvas) is a starting reference only. Re-derive tokens so the product sits well next to Quote Intelligence. |
| Interaction and copy | Dense, engineering-native, keyboard-first. Single-key tool shortcuts (balloon, select, pan, text capture), arrow keys through table rows, `Esc` cancels. Plain shop language: "balloon", "characteristic", "sample", "nominal", "tolerance". Status words are exactly `OPEN`, `OK`, `NG`, and rollup `PASS`, `OPEN`, `FAIL`. |
| Supported layouts and accessibility | Desktop first, with a usable tablet layout for inspection at the machine. Never rely on color alone for status: pair color with the status word. All dialogs close on `Esc` and suppress background shortcuts while open. Verify at least: keyboard-only balloon placement, screen-reader names for table fields, and contrast of status colors. |

For the changed flow, describe what a user sees with empty data, during an operation, after success, and on failure. Use the actual supported inputs, viewport or device and assistive settings for verification.

## Principles carried over from QC Assistant

1. **Trust is visible.** Show computed limits next to the entered values. Show why a row is `OPEN` (missing limit, missing sample) instead of leaving it blank.
2. **One-to-one mapping.** A balloon number always matches exactly one table row, and the same number appears on the exported PDF and workbook.
3. **No surprises on export.** Before export, show what is still open. Never export a silent partial result.
4. **Local is the default state.** The interface must not imply an account or upload is needed. Cloud actions are explicit and labeled.
5. **Recoverable edits.** Dragging balloons and editing values can be undone. Destructive actions confirm.

## Examples for the first slice

**Empty state.** "Upload a drawing PDF to start." Shows the file picker and a link to a synthetic sample.
**During an operation.** OCR or export shows progress and can be cancelled. The session stays usable.
**Success.** Export confirms the file names and the overall status.
**Failure.** An unreadable PDF or an OCR failure shows a plain message and the session continues. Nothing already entered is lost.

[Worked example for local save and reopen](examples/qia-local-reopen.md)
