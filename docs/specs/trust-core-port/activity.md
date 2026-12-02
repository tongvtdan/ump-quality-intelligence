# Trust core port activity

All [task checks](tasks.md) were PENDING when the bundle was created.

## Planning note

2 December 2026: bundle created from the [reuse map](../../reference/reuse-map.md) wave 1 rows. Limits and status were already ported and reviewed. Recommended order: T2 and T6 first, then T3, T4, T5.

## Recording a real attempt

Append an H2 E-numbered entry with Task, Timestamp, Candidate, Environment, Procedure, Result, and Observation fields. Link the task's Evidence field to it once the check runs.

## Decisions 2 December 2026 (T2)

- Scope: only the unit conversion, default-unit, and dual-dimension parts of `verify-unit-parsing.mjs` move with T2. Its dimension-text parts move with T3. `verify-drawing-units.mjs` and `verify-shared-drawing-units.mjs` are Playwright checks of persistence, the Supabase adapter, and exports, so they cannot live in the pure core. They are deferred to M2 (local persistence and export) and M5 (cloud).
- `parseAngleToDecimal` is not ported. QIA already has the stricter, exact-arithmetic `parseAngleToArcseconds`, and the lenient source parser would regress it. `formatDecimalToDms` is ported.
- Conservative deviations from the source, each covered by tests: an unsupported unit pair returns null instead of the unconverted value; numeric text must be a complete number (`12abc` is rejected, the source read it as 12); a secondary nominal that is present but unreadable is reported inconsistent, where the source reported consistent. A dual dimension with no secondary is still treated as nothing to check.
- Known floating-point edge: `isDualDimensionConsistent` compares the raw difference to epsilon, so a nominal exactly 0.02 away (for example 25.4 mm against 1.02 in) is rejected because `1.02 - 1` is `0.02000000000000002`. This errs toward rejection. It is left as is and the boundary tests use values just inside and just beyond the epsilon.

## E1

- Task: T2
- Timestamp: 2 December 2026, 13:05 local time
- Candidate: uncommitted working tree on `feature/m1-units`, based on `965b3ae`. Units, index, and units test snapshot SHA-256 begins `7015962356b1`.
- Environment: macOS arm64, Node 24.22.0, TypeScript 7.0.2, Vitest 5.1.2.
- Procedure: from the repo root, `node_modules/.bin/vitest run`; `tsc -p tsconfig.json` in `packages/core` and `apps/web`; `vite build` in `apps/web`; an import scan and a strip-list scan over `packages/core/src`. The `corepack pnpm` wrappers could not run in this session because pnpm tried to purge and reinstall `node_modules` without a terminal, so the underlying binaries were called directly.
- Result: PASS
- Observation: These are the author's checks only. T2 stays PENDING until an independent reviewer passes it. 240 tests passed in 3 files (179 existing, 61 new), all exit 0. Both typechecks exited 0 and the build exited 0. The import scan found no React, DOM, Node, or network use, and the strip scan found no private references. Missing or unreadable inputs return null or an inconsistent result, never a converted or accepted value. `corepack pnpm typecheck`, `test`, and `build` are PENDING in a normal terminal.

## Review 2 December 2026 (T2, self-review)

The writer reviewed their own candidate in the same session, so this is a self-review and not independent verification. It compared the ported functions with the `e22fb30` source on a differential grid and re-ran tolerance results through `getLimits` and `getStatus`. The first review pass printed only the first 400 differences, so it did not check every supported-pair linear difference. The re-run after the fixes printed all of them.

Findings on the first candidate (the E1 candidate, before the fixes):

- F1, P1, fail-open: `convertToleranceString` returned unconvertible text unchanged. The strict number reader also rejected exponent notation that `getLimits` accepts. With nominal 25.4 mm converted to 1 in, tolerance `±5e-1` stayed as printed, the limits became 0.5 to 1.5, and a 1.4 in sample read `OK`. The source converted it to `±0.0197` and the sample read `NG`.
- F2, P3, display only: `formatDecimalToDms` read whitespace as `0°`, `0x10` as `16°`, `true` as `1°`, and an empty array as `0°`.
- F3, P3: `convertLinearValue` threw a `RangeError` for a decimal count outside 0 to 100 and silently coerced `NaN` and `1.5`.

Fixes: a shared internal reader in `units/number.ts` accepts the same numeric tokens as the limits parser (comma decimals, a trailing point, exponents) and rejects the rest. The E2 converter returned null for unreadable cross-unit numeric tokens. Its handling of readable tokens still accepted some invalid tolerance syntax and could rewrite signs, as the independent review below found. `formatDecimalToDms` returns empty text for anything that is not a finite number or a complete numeric string. `convertLinearValue` returns null for an invalid decimal count.

Source behaviors the port intentionally does not keep, found by the full differential: `0x10` read as 0, `12abc` read as 12, and `1,5` read as 1 (the source dropped the comma fraction, where the limits parser reads 1.5). The tolerance text `±0.1 MAX` and `+0.1/-0.1/0.2` were converted lossily by the source. They now return null.

## E2

- Task: T2
- Timestamp: 2 December 2026, 13:12 local time
- Candidate: uncommitted working tree on `feature/m1-units`, based on `965b3ae`. Units, index, and units test snapshot SHA-256 begins `45333baabaa7`.
- Environment: macOS arm64, Node 24.22.0, TypeScript 7.0.2, Vitest 5.1.2.
- Procedure: from the repo root, `node_modules/.bin/vitest run`; `tsc -p tsconfig.json` in `packages/core` and `apps/web`; `vite build` in `apps/web`; an import scan and a strip-list scan over `packages/core/src`; an untruncated differential against the source over 28 values, 6 unit pairs, 24 tolerance strings, 6,001 DMS values twice, and 200,000 random DMS values twice. The `corepack pnpm` wrappers still could not run in this session (pnpm tries to purge and reinstall `node_modules` without a terminal).
- Result: PASS
- Observation: These are the author's checks only, and T2 stays PENDING until a reviewer other than the writer passes it. 274 tests passed in 3 files, exit 0, including the F1 regression (a converted row with a 1.4 in sample reads `NG`, and a row whose tolerance cannot convert stays `OPEN`). Both typechecks and the build exited 0. The import scan and strip scan found nothing. The differential found no difference from the source on supported unit pairs except the intended ones listed above. The DMS grid matched the source exactly and no value formatted as 60 minutes or 60 seconds. `corepack pnpm typecheck`, `test`, and `build` are PENDING in a normal terminal.

The independent review of E2 found that the F1 regression covered unreadable tokens only. An unsigned pair could still gain valid signs, a signed pair could change signs, an unsigned single value could become unilateral, and some valid tolerance forms were rejected.

## Decision 2 December 2026 (T2 tolerance conversion)

- The converter and limits calculation share the existing tolerance grammar. Conversion preserves each offset sign and treats a value with no sign as symmetric. Bare `MAX` and `MIN` carry the nominal's bound type. A value followed by either keyword is an absolute bound in the source unit. Explicit suffixes must match that unit, including the inch mark for `IN`.
- Keep the nearest rounding already used for unit conversion, four decimal places for inches and three for millimetres. This preserves the requested output, including `+0.05/+0.02` mm becoming `+0.002/+0.0008` in. Rounding can widen or tighten each bound by up to half of the target unit's rounding increment at ordinary drawing magnitudes. A separately rounded nominal can add its own error. A sample within that rounding interval can change verdict after conversion.

## E3

- Task: T2
- Timestamp: 2 December 2026, 13:19 ICT (UTC+07:00)
- Candidate: uncommitted working tree on `feature/m1-units`, HEAD `11625986dcd9`. SHA-256 of the six T2 code/test paths and contents in lexical order, separated by null bytes, begins `781431a7e62e`.
- Environment: macOS arm64, Node 24.22.0, pnpm 11.8.0, TypeScript 7.0.2, Vitest 5.1.2, Vite 7.3.8.
- Procedure: from the repository root, run `node_modules/.bin/vitest run packages/core/test/units.test.ts` before the fix. Refresh the frozen install with `corepack pnpm install --frozen-lockfile --offline --store-dir <existing-store>`, then run `corepack pnpm typecheck`, `corepack pnpm test`, and `corepack pnpm build`. Compare `getLimits` to HEAD using generated nominals, tolerances, and unit contexts. Scan the core source imports and the six T2 code/test files against the strip list, then run `git diff --check`.
- Result: PASS
- Observation: Before the fix, the focused suite exited 1 with 22 failures. After the fix, frozen install, both typechecks, all 298 tests, the Vite build, and the scans exited 0. The test suite checked 1,071 generated tolerance and nominal combinations against converted limits. The separate probe matched HEAD on all 2,604 `getLimits` cases, including angular input and conflicting limit markers. The import scan found only relative imports in nine core source files. These are implementation checks. T2 remains PENDING independent re-review.

## E4

- Task: T2
- Timestamp: 2 December 2026, 13:35 ICT (UTC+07:00)
- Candidate: uncommitted working tree on `feature/m1-units`, HEAD `11625986dcd9`. A separate Codex reviewer verified the [E3](#e3) six-file SHA-256 `781431a7e62eda666212d74d4df0c1c2b5dfa1646e1de2b2d533a873cf4a54ab`. The closeout matched the full digest against the current files.
- Environment: local macOS arm64, Node 24.22.0, pnpm 11.8.0 and Vitest 5.1.2.
- Procedure: From the repository root, run `corepack pnpm typecheck`, `corepack pnpm test --no-cache --no-fsModuleCache`, and `git diff --check`. Build the web app with Vite to a temporary directory. Compare `getLimits` with HEAD and check converted bounds and verdicts in both unit directions. Scan the six changed code and test files for strip-list indicators and the core for forbidden imports.
- Result: PASS
- Observation: All four E2 findings are closed. Unsigned pairs leave the row `OPEN`, signed pairs preserve both signs, unsigned singles remain symmetric, and supported tolerance syntax converts. The reviewer reported 298 passing application tests, 244,494 matching `getLimits` comparisons, 5,280 bound checks, and 84,480 verdict checks. All observed verdict changes fell within the documented rounding interval. Exact conversions, fractional arcseconds, DMS carry, and rejection of inconsistent dual dimensions also passed.
- Nonblocking P3: The direct call `convertLinearValue('1e308', 'IN', 'MM')` returns `Infinity`. Tolerance conversion rejects that input, the default dual-dimension check reports inconsistency, and the resulting inspection nominal leaves the row `OPEN`. [Linear conversion](../../../packages/core/src/units/linear.ts)
