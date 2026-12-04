# Trust core port requirements

Outcome: the remaining wave 1 slices from the [reuse map](../../reference/reuse-map.md) live in `packages/core` as typed, tested, DOM-free code, so later milestones build on verified math.

In scope: unit conversion and dual dimensions, dimension and tolerance parsing, repeated-dimension occurrences, batch sample entry, balloon geometry, and the typed characteristic model.

Out of scope: UI, PDF rendering, export, OCR, persistence, and cloud. The limits and status slice is already done and reviewed (see [project state](../../../PROJECT_STATE.md)).

## R1

Behavior: linear and angular values convert between millimetres, inches, and degrees-minutes-seconds without precision loss beyond the documented `Number` limit, and a dual dimension (`MM [IN]`) is accepted only when both parts agree.

Acceptance: synthetic cases convert `25.4 mm` to `1 in` exactly, parse `0° 1' 8.21"` to the expected arcseconds, accept a consistent `25.4 [1.000]` pair, and reject an inconsistent pair as unparsed so status stays `OPEN`.

## R2

Behavior: dimension and tolerance text parses to nominal, tolerance, and unit context. Text that cannot be parsed returns an explicit failure, never a guessed value.

Acceptance: table-driven cases cover bilateral, unilateral, `MAX`, `MIN`, radius and diameter prefixes, and empty or malformed text. Each unparseable case yields a failure result and the downstream status is `OPEN`.

## R3

Behavior: a repeated dimension such as `3X Ø10 ±0.1` expands to linked occurrences `5.1`, `5.2`, `5.3`, and a drawing is complete only when every occurrence in a group has consistent quantity and expansion metadata.

Acceptance: expanding `3X` at index `5` yields exactly three linked rows. A group with conflicting metadata reports `OPEN`.

## R4

Behavior: pasted grids and auto-fill compute sample updates for the intended rows only and reject malformed cells without altering other samples.

Acceptance: a pasted grid with one malformed cell updates the valid cells and reports the malformed one. Auto-fill never overwrites an explicit sample unless requested.

## R5

Behavior: balloons store normalized `0..1` coordinates and map to the same PDF point at every rotation (0, 90, 180, 270) and page size.

Acceptance: for a synthetic page, a point rotated and mapped at each rotation lands within 1e-9 of the expected PDF point, and a round trip returns the original fraction. Out-of-range input is clamped.

## R6

Behavior: the characteristic model is a typed, versioned shape that all slices share, with no DOM, React, or network imports in `packages/core`.

Acceptance: the model carries a schema version, `pnpm typecheck` passes, and an import scan finds no forbidden imports in `packages/core/src`.

## Acceptance and uncertainty

All checks are PENDING until run against an implemented candidate. Math and geometry slices need an independent second review before PASS ([workflow](../../../WORKFLOW.md)).

Continue with [technical design](design.md), [tasks](tasks.md), and [activity](activity.md).
