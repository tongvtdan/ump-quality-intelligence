# Trust core port design

Smallest design: port one slice per task into the target paths in the [reuse map](../../reference/reuse-map.md). Convert the source verification script to a Vitest suite first, watch it pass against the ported code, and put a provenance comment naming the source path and commit at the top of each ported file. Clear the [strip list](../../open-source-hygiene.md#strip-list) before the first commit with ported code.

## Decisions and traceability

| Requirement | Mechanism | Check |
| --- | --- | --- |
| [R1](requirements.md#r1) | `packages/core/src/units/`. Reuse the existing `Decimal` helpers for exact arithmetic | Vitest from `verify-unit-parsing`, `verify-drawing-units`, `verify-shared-drawing-units` |
| [R2](requirements.md#r2) | `packages/core/src/parsing/`, returning a result type with an explicit failure | Vitest from `verify-text-capture` (parsing part) |
| [R3](requirements.md#r3) | `packages/core/src/occurrences/`, extending the existing completeness check | Vitest from `verify-repeated-dimensions` |
| [R4](requirements.md#r4) | `packages/core/src/samples/` | Vitest from `verify-batch-samples` |
| [R5](requirements.md#r5) | `packages/core/src/balloons/` | Vitest from `verify-drawing-rotation`, plus a four-rotation property test |
| [R6](requirements.md#r6) | `packages/core/src/model/` | Typecheck and an import scan |

## Ownership and dependencies

Units come first because parsing, occurrences, and samples depend on them. Parsing, occurrences, and samples can then run in parallel. Balloon geometry and the model are independent of units. The public API is re-exported from `packages/core/src/index.ts`.

## Failure handling

Unparseable or inconsistent input returns a failure value. Inspection status stays `OPEN`, never `OK`. Numeric comparison uses `Number` after exact decimal arithmetic. The precision limit is already recorded in project state.

## Verification strategy

Each slice gets table-driven tests with boundary cases, one realistic failure, and an independent reviewer who did not write it. Run `corepack pnpm typecheck` and `corepack pnpm test` from the root.

See [task dependencies](tasks.md) and [activity](activity.md).
