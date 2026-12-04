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

## E5

- Task: T3
- Timestamp: 3 December 2026, 08:29 ICT (UTC+07:00)
- Candidate: `develop` at `95b642d` with only the initial inspection regression tests added.
- Environment: macOS arm64, Node 24.22.0, pnpm 11.8.0, Vitest 5.1.2.
- Procedure: From the repository root, run `corepack pnpm test --no-cache --no-fsModuleCache packages/core/test/inspection.test.ts`.
- Result: FAIL
- Observation: Six assertions reproduced false `OK` verdicts. Three dual dimensions had contradictory, unreadable, or empty secondary nominals. Three readings supplied a linear unit to a specification with no resolved unit. The matching dual control passed.

## E6

- Task: T3
- Timestamp: 3 December 2026, 08:36 ICT (UTC+07:00)
- Candidate: Uncommitted T3 changes on `develop` at `95b642d`. SHA-256 over the seven changed core paths and file contents, sorted by path and separated by null bytes, is `c072fab7446398871f0dd788a20bd7f553d9377f4e1bec52b2c0a90f80a629fc`.
- Environment: macOS arm64, Node 24.22.0, pnpm 11.8.0, Vitest 5.1.2.
- Procedure: From the repository root, run `corepack pnpm test --no-cache --no-fsModuleCache`, `corepack pnpm typecheck`, `corepack pnpm build --outDir /tmp/qia-qia03-dist`, and `git diff --check`. Inspect imports and changed source and test files against the strip list.
- Result: PASS
- Observation: All 357 tests passed. The source callout cases from `verify-unit-parsing.mjs` and `verify-text-capture.mjs` at `e22fb30` run through the public parser. Invalid callouts return a reason, mismatched dual nominals stay `OPEN`, and a reading that supplies a linear unit to a bare specification is `NG`. An initial parser test exposed a collision between `MIN` and angular minutes. The final case treats a bare terminal `MIN` as a minimum bound and recognizes standalone angular minutes with an apostrophe. The changes keep printed tolerances for inspection math and use QIA's existing dual nominal consistency threshold. Table extraction for general tolerances requires drawing context and remains outside the callout parser. Independent review is pending.

## E7

- Task: T3
- Timestamp: 3 December 2026, 08:59 ICT (UTC+07:00)
- Candidate: E6 on `develop` at `95b642d` with new cases in `dimension.test.ts` and `inspection.test.ts`. Implementation matched the E6 snapshot before adding the tests.
- Environment: macOS arm64, Node 24.22.0, pnpm 11.8.0, Vitest 5.1.2.
- Procedure: From the repository root, run `corepack pnpm test --no-cache --no-fsModuleCache packages/core/test/dimension.test.ts packages/core/test/inspection.test.ts` before editing the implementation.
- Result: FAIL
- Observation: Exit 1 with seven failed cases and 239 passing. The parser accepted MAX paired with MIN in both directions. Row status returned `OK` for both directions and for an unreadable secondary tolerance. The split tolerance failed parsing with an inch drawing default, and a metric reading against the equivalent saved row returned `NG`. Rounded dual controls passed.

## E8

- Task: T3
- Timestamp: 3 December 2026, 09:01 ICT (UTC+07:00)
- Candidate: Uncommitted T3 changes on `develop` at `95b642d`. SHA-256 `0e4460fb5c1278fc7a10a045d126a22b1ca3d8f71ea5015e4a6c0fb6d49ebec8`. The snapshot uses the seven paths returned by `git ls-files -m -o --exclude-standard packages/core` in lexical order. Hash each path and its file contents in sequence, each followed by a NUL byte.
- Environment: macOS arm64, Node 24.22.0, pnpm 11.8.0, TypeScript 7.0.2, Vitest 5.1.2, Vite 7.3.8, Python 3.14.7.
- Procedure: From the repository root, run `corepack pnpm install --frozen-lockfile --offline --store-dir /private/tmp/qia-m0.oksI96/store` using the existing local store, `corepack pnpm typecheck`, `corepack pnpm test --no-cache --no-fsModuleCache`, `corepack pnpm build --outDir /tmp/qia-qia03-review-dist.ELHXXL` using a fresh temporary directory, `python3 scripts/validate_template.py`, `python3 -m unittest discover -s tests -v`, and `git diff --check`. Scan core imports, candidate whitespace including untracked files, and strip-list indicators.
- Result: PASS
- Observation: All workspace commands exited 0. All 370 application tests and 41 documentation tests passed. The scans found only relative core imports and no strip-list indicators or trailing whitespace. In the synthetic tests, opposite bounds are rejected at capture and leave saved rows and their drawings `OPEN`. An unreadable secondary tolerance also leaves both `OPEN`. The split tolerance resolves to `MM`, with bounds of 24.9 and 25.1, even under an inch drawing default. Rounded controls retain `PASS` and `FAIL` at the same primary limits in both unit directions. The guard checks whether the secondary can supply the same upper and lower bound directions. Numeric verdicts use the printed primary limits. A nominal-only secondary is still allowed. Independent review of this snapshot is PENDING.

### E8 independent review

A separate Codex reviewer matched the E8 fingerprint and confirmed the original fixes. R1 failed because two-sided dual ranges could pass despite having no overlap. R2 failed because parsing `25. mm ±0.1` dropped the printed metric unit. The reviewer also found that saved dual rows rejected valid unit-tagged readings when the limits calculation inferred the primary unit from the secondary.

## E9

- Task: T3
- Timestamp: 3 December 2026, 09:48 ICT (UTC+07:00)
- Candidate: E8 on `develop` at `95b642d` with regression cases added to `dimension.test.ts` and `inspection.test.ts`. The seven-file E8 fingerprint matched before the test edits.
- Environment: macOS arm64, Node 24.22.0, pnpm 11.8.0, Vitest 5.1.2.
- Procedure: From the repository root, run `corepack pnpm test --no-cache --no-fsModuleCache packages/core/test/dimension.test.ts packages/core/test/inspection.test.ts` before changing the implementation.
- Result: FAIL
- Observation: Exit 1 with nine failures and 248 passes. Capture accepted three disjoint pairs and lost the printed metric unit after a trailing decimal point or comma. Saved rows with disjoint ranges returned `OK` in both unit directions. Saved rows with an inferred primary unit returned `NG` for valid readings tagged with that unit. The rounded and touching-range controls passed.

## E10

- Task: T3
- Timestamp: 3 December 2026, 09:50 ICT (UTC+07:00)
- Candidate: Uncommitted T3 changes on `develop` at `95b642d`. SHA-256 `ea6fde67cd257a5736183ca24963f1ce761ddade0f9bde224a940ca48ea8f111` across eight core paths, using the E8 path and NUL-byte procedure.
- Environment: macOS arm64, Node 24.22.0, pnpm 11.8.0, TypeScript 7.0.2, Vitest 5.1.2, Vite 7.3.8, Python 3.14.7.
- Procedure: From the repository root, run `corepack pnpm typecheck`, `corepack pnpm test --no-cache --no-fsModuleCache`, `corepack pnpm build --outDir /tmp/qia-qia03-e10-dist.mTsXRm` using a fresh directory, `python3 scripts/validate_template.py`, `python3 -m unittest discover -s tests -v`, and `git diff --check`. Scan core imports, candidate whitespace including untracked files, and strip-list indicators. In a separate temporary workspace with the same manifests and lockfile, run `corepack pnpm install --frozen-lockfile` with a fresh store. The first fetch was blocked by sandbox network restrictions. The retry with network approval installed all 41 locked packages.
- Result: PASS
- Observation: All 381 application tests and 41 documentation tests passed, and type-check, build, fresh frozen install, and scans exited 0. Capture rejects disjoint dual ranges. Saved rows with those ranges and their drawing and project rollups stay `OPEN`. `25. mm ±0.1` and its comma equivalent resolve to `MM` even with an inch default. Saved rows use the same resolved primary unit for limits and samples, so matching units pass and wrong units or out-of-range readings fail. Valid duals with overlapping or touching ranges retain the primary verdicts. The range comparison allows floating-point conversion roundoff at a shared endpoint. Independent review of E10 is PENDING.

## E11

- Task: T3
- Timestamp: 3 December 2026, 10:44 ICT (UTC+07:00)
- Candidate: Uncommitted E10 on `develop` at `95b642d`. A separate Codex reviewer matched the eight-file SHA-256 `ea6fde67cd257a5736183ca24963f1ce761ddade0f9bde224a940ca48ea8f111`.
- Environment: macOS arm64, Node 24.22.0, pnpm 11.8.0, Vitest 5.1.2, and Brave.
- Procedure: The independent reviewer reran type-check, 381 application tests, build, 41 documentation tests, whitespace and core scans, and 126 direct public API assertions. A second agent audited `apps/web`. The coordinator ran `corepack pnpm dev --host 127.0.0.1 --port 5173 --strictPort` and verified that `/` renders. A temporary Vite page loaded a copy of the E10 core on a separate loopback port. In Brave, enter `25 +0.1 mm/-0.1`, then leave the sample empty or enter `25.1 mm` or `25.11 mm`. Replace the callout with `25 ±garbled` for the failure case.
- Result: FAIL
- Observation: The E8 findings closed and R2 passed. R1 failed. `25.4 mm ±1 [1.000 in ±0.004]` allows `26.3 mm` to produce `OK` and drawing `PASS` even though the secondary upper bound converts to `25.5016 mm`. `25.4 mm MIN [1.019 in MIN]` also allows `25.4 mm` through despite a secondary minimum of `25.8826 mm`. The stock app serves its React shell. In the temporary page, `MM` limits were 24.9 and 25.1. The row and drawing were `OPEN`/`OPEN`, `OK`/`PASS`, and `NG`/`FAIL` for the three samples above. A malformed tolerance returned both to `OPEN`.

## E12

- Task: T3
- Timestamp: 3 December 2026, 11:29 ICT (UTC+07:00)
- Candidate: E10 on `develop` at `95b642d` with regression cases added to `dimension.test.ts` and `inspection.test.ts` by the test agent. Production code was still at E10.
- Environment: macOS arm64, Node 24.22.0, pnpm 11.8.0, Vitest 5.1.2.
- Procedure: Before editing production code, run `corepack pnpm test --no-cache --no-fsModuleCache packages/core/test/dimension.test.ts packages/core/test/inspection.test.ts` from the repository root.
- Result: FAIL
- Observation: Exit 1 with ten failures and 260 passes. Five inconsistent dual callouts parsed successfully, and the five equivalent saved-row cases returned `OK` for readings inside their primary bound. The cases cover overlapping ranges, both one-sided bound directions, and a fine-precision discrepancy. Existing controls and three new rounded controls passed.

## E13

- Task: T3
- Timestamp: 3 December 2026, 11:30 ICT (UTC+07:00)
- Candidate: Uncommitted T3 changes on `develop` at `95b642d`. SHA-256 `b7f91ce5488dc85f0597bde2564d4d311f558dd2af003f7b9c4ea02692c0eb49` across nine core files using the E8 path and NUL-byte procedure.
- Environment: macOS arm64, Node 24.22.0, pnpm 11.8.0, TypeScript 7.0.2, Vitest 5.1.2, Vite 7.3.8, Python 3.14.7.
- Procedure: Run `corepack pnpm typecheck`, `corepack pnpm test --no-cache --no-fsModuleCache`, `corepack pnpm build --outDir /tmp/qia-qia03-e13-dist.abGtdU` using a fresh build path, `python3 scripts/validate_template.py`, `python3 -m unittest discover -s tests -v`, and `git diff --check`. Scan changed core files including untracked files. Run a frozen offline install in an isolated workspace with the same manifests and lockfile and the populated E10 package store. In a temporary bundle, compare current `getLimits` and `convertToleranceString` with the copy of E10 used for the E11 runtime check.
- Result: PASS
- Observation: Type-check, 394 application tests, build, clean frozen install, documentation checks, and scans exited 0. The differential matched all 968 limit calculations and 88 tolerance conversions. Capture rejects all new disagreements and saved rows, drawings, and projects stay `OPEN`. The check compares corresponding bounds in inches. It adds half a printed increment for each nominal and its contributing offset, or for the absolute limit directly. Integer shorthand and numeric fields use the existing QIA conversion precision of three decimal places for millimetres and four for inches. Printed decimal digits and exponents determine the allowance when present. Rounded controls pass and readings still use the primary limits. Independent review of E13 is pending.

## E14

- Task: T3
- Timestamp: 3 December 2026, 11:32 ICT (UTC+07:00)
- Candidate: E13 on `develop` at `95b642d` plus focused regressions. The independent reviewer matched the nine-file E13 fingerprint before the edits.
- Environment: macOS arm64, Node 24.22.0, pnpm 11.8.0, Vitest 5.1.2.
- Procedure: Run `corepack pnpm test --no-cache --no-fsModuleCache packages/core/test/inspection.test.ts -t 'numeric unilateral tolerance'` on E13. After correcting numeric fallback, run `corepack pnpm test --no-cache --no-fsModuleCache packages/core/test/dimension.test.ts packages/core/test/inspection.test.ts` with regressions for conflicting window widths and nominal-only pairs.
- Result: FAIL
- Observation: The unary numeric-tolerance test exited 1 because the saved row returned `OK` when a number was treated as if it preserved printed digits. The separate focused run exited 1 with four failures and 271 passes. For `25.4 mm ±0.0500 [1.00000 in ±0.00010]`, both endpoint checks used nominal rounding to hide a disagreement of 0.09492 mm in window width. `25.4000 mm ±0.0020 [1.019000 in]` also passed the previous nominal threshold despite conflicting printed values. Both pairs passed capture and could give a false `OK` for saved readings.

## E15

- Task: T3
- Timestamp: 3 December 2026, 11:34 ICT (UTC+07:00)
- Candidate: Uncommitted T3 on `develop` at `95b642d`. SHA-256 `b43cda0be4bc78b306bf14cb7b3204fdc22d870fc4f0fb7c50cbc29d6b3cf8bf` across nine core files using the E8 path and NUL-byte procedure.
- Environment: macOS arm64, Node 24.22.0, pnpm 11.8.0, TypeScript 7.0.2, Vitest 5.1.2, Vite 7.3.8, Python 3.14.7.
- Procedure: Run `corepack pnpm typecheck`, `corepack pnpm test --no-cache --no-fsModuleCache`, `corepack pnpm build --outDir /tmp/qia-qia03-e15-dist.9msyTM` with a fresh build path, `python3 scripts/validate_template.py`, `python3 -m unittest discover -s tests -v`, and `git diff --check`. Scan changed core files including untracked files. Run `corepack pnpm install --frozen-lockfile --offline` in a fresh temporary workspace with the pinned manifests and lockfile, using the populated E10 store.
- Result: PASS
- Observation: All 399 application tests, type-check, clean frozen install, and build passed. Capture and saved inspection share the same precision-based nominal and bound comparison in both unit directions. For two-sided limits, nominal rounding permits a common shift, and the difference in width must fit the rounding of the contributing offsets. The E10 disjoint-window check still applies. Number-valued tolerances use conversion precision for both symmetric and unilateral limits. Conflicts stay `OPEN` through rollups and the rounded primary verdicts pass. The public T2 `isDualDimensionConsistent` helper keeps its existing contract. Independent review of E15 is pending.

## E16

- Task: T3
- Timestamp: 3 December 2026, 11:35 ICT (UTC+07:00)
- Candidate: A separate Codex reviewer matched the nine-file E15 SHA-256 `b43cda0be4bc78b306bf14cb7b3204fdc22d870fc4f0fb7c50cbc29d6b3cf8bf` on `develop` at `95b642d`.
- Environment: macOS arm64, Node 24.22.0, pnpm 11.8.0, Vitest 5.1.2, Vite 7.3.8.
- Procedure: Independently run type-check, Vitest, Vite build to a temporary directory, template validation, documentation tests, `git diff --check`, and core import, whitespace, and strip-indicator scans. Exercise public capture and inspection entry points with synthetic boundary cases. Generate physically identical metric and inch callouts by rounding their printed nominal and offset values independently and check each eligible pair in both primary unit directions.
- Result: PASS
- Observation: R1 and R2 passed. All 399 application tests, 181 direct API assertions, and 3,090 generated overlapping rounded callouts passed, as did type-check, build, 41 documentation tests, and the scans. The generated test excluded 135 pairs with disjoint printed windows under the existing disjoint-range rule. The E11 and E14 counterexamples now fail capture and leave saved rows, drawings, and projects `OPEN`. Valid rounded and touching controls keep their primary verdicts. The reviewer found no blocker in the tested scope.

## E17

- Task: T4
- Timestamp: 3 December 2026, 12:05 ICT (UTC+07:00)
- Candidate: E15 on `develop` at `95b642d` plus the QIA-native `occurrences.test.ts`. The nine-file E15 fingerprint matched before any T4 edits.
- Environment: macOS arm64, Node 24.22.0, pnpm 11.8.0, Vitest 5.1.2.
- Procedure: Run `corepack pnpm test --no-cache --no-fsModuleCache packages/core/test/occurrences.test.ts` from the repository root before implementing T4.
- Result: FAIL
- Observation: Exit 1 with 20 failures. E15 had no public expansion function. Two isolated rollups also returned `PASS` for rows with expanded metadata and a quantity of one or no quantity. The read-only QC Assistant checkout pointed to an unmounted archive, so the tests follow QIA's local R3 contract. Upstream script parity is PENDING.

## E18

- Task: T4
- Timestamp: 3 December 2026, 12:06 ICT (UTC+07:00)
- Candidate: Uncommitted T3 and T4 core on `develop` at `95b642d`. SHA-256 `59912c484c9e5ed1ef4fb4cedd950c8307b185709cde41f0be4ed0da66bfccee` across 11 core files using the E8 path and NUL-byte procedure.
- Environment: macOS arm64, Node 24.22.0, pnpm 11.8.0, Vitest 5.1.2, Vite 7.3.8, Python 3.14.7.
- Procedure: From the repository root, run `corepack pnpm typecheck`, `corepack pnpm test --no-cache --no-fsModuleCache`, `corepack pnpm build --outDir /tmp/qia-t4-e18-dist.GDWcH6` with a fresh build directory, `python3 scripts/validate_template.py`, `python3 -m unittest discover -s tests -v`, and `git diff --check`. Scan core imports and changed file contents for whitespace and strip-list indicators. Verify a frozen offline install in a temporary workspace with the pinned manifests and lockfile and the populated E10 store.
- Result: PASS
- Observation: The new R3 suite and all 419 application tests passed, along with type-check, build, clean frozen install, documentation checks, and scans. The public expander turns a parsed `3X` at index `5` into exactly `5.1`, `5.2`, and `5.3`, with a shared group identity and separate blank sample maps. It rejects repeat quantities outside 2–1,000, invalid indexes, absent group identity, premeasured rows, and rows already expanded. Complete conforming groups roll up to `PASS`. Incomplete or conflicting groups stay `OPEN`, and measured failures retain precedence. This is a QIA-native implementation from the local acceptance contract. The exact upstream script remains unavailable.

## E19

- Task: T4
- Timestamp: 3 December 2026, 12:07 ICT (UTC+07:00)
- Candidate: E18 on `develop` at `95b642d` with a duplicate-ID regression and legacy no-ID control. The independent reviewer verified the frozen E18 fingerprint before the test edit.
- Environment: macOS arm64, Node 24.22.0, pnpm 11.8.0, Vitest 5.1.2.
- Procedure: Give the third measured occurrence the second row's ID while preserving all unique occurrence indices. Before changing the completeness logic, run `corepack pnpm test --no-cache --no-fsModuleCache packages/core/test/occurrences.test.ts` from the repository root.
- Result: FAIL
- Observation: Exit 1 with one failure and 19 passes. A drawing with duplicated row identity reported `PASS`. The control with omitted IDs and valid group identity and indices passed.

## E20

- Task: T4
- Timestamp: 3 December 2026, 12:08 ICT (UTC+07:00)
- Candidate: Uncommitted T3 and T4 core on `develop` at `95b642d`. SHA-256 `1192e89daeba9b2deef40f132984ca6e0d72d0b9bcc86e222df2e323565050ce` across 11 core files, using the E8 path and NUL-byte procedure.
- Environment: macOS arm64, Node 24.22.0, pnpm 11.8.0, Vitest 5.1.2, Vite 7.3.8, Python 3.14.7.
- Procedure: Run `corepack pnpm typecheck`, `corepack pnpm test --no-cache --no-fsModuleCache`, `corepack pnpm build --outDir /tmp/qia-t4-e20-dist.WJDqYz`, `python3 scripts/validate_template.py`, `python3 -m unittest discover -s tests -v`, and `git diff --check`. Scan core imports, whitespace, and strip indicators. E18 verified the same manifests and lockfile with a fresh frozen offline install.
- Result: PASS
- Observation: All 419 application tests, type-check, build, documentation checks, and scans exited 0. Linked groups with duplicate row IDs now keep the drawing and project `OPEN`. Groups whose older rows omit IDs still pass with unique occurrence indices, valid metadata, and independent conforming measurements. Upstream script comparison remains PENDING.

## E21

- Task: T4
- Timestamp: 3 December 2026, 12:09 ICT (UTC+07:00)
- Candidate: A separate Codex reviewer matched the 11-file E20 SHA-256 `1192e89daeba9b2deef40f132984ca6e0d72d0b9bcc86e222df2e323565050ce` on `develop` at `95b642d`.
- Environment: macOS arm64, Node 24.22.0, pnpm 11.8.0, Vitest 5.1.2.
- Procedure: Rerun `corepack pnpm typecheck`, `corepack pnpm test --no-cache --no-fsModuleCache`, `git diff --check`, and core import, whitespace, and strip-indicator scans. Bundle the public API in a temporary Node harness and check the full capture, expansion, and status path with synthetic rows and malformed group metadata in different row orders.
- Result: PASS
- Observation: Local R3 passed. All 419 application tests and 72 independent API assertions passed. The reviewer confirmed exact expansion labels, row state isolation, refusal to reassign measurements or expand twice, malformed-group `OPEN`, and `FAIL` precedence. Mixed groups with duplicate present IDs remain `OPEN`, and legacy groups with omitted IDs and valid indices can still pass. The upstream script comparison is PENDING because the archive volume is unmounted.

## E22

- Task: T4
- Timestamp: 3 December 2026, 12:29 ICT (UTC+07:00)
- Candidate: Uncommitted T3 and T4 core on `develop` at `95b642d`. SHA-256 `49100ecfcdebdbbefc1bb976d318168582564bf8b8c22089d1db63e1f29e49a8` across 11 core files, using the E8 path and NUL-byte procedure. The E20 fingerprint matched before adding upstream-derived synthetic cases. Production code is the independently reviewed E20 implementation.
- Environment: macOS arm64, Node 24.22.0, pnpm 11.8.0, Vitest 5.1.2, Vite 7.3.8, Python 3.14.7.
- Procedure: With the archive mounted, read the pinned QC Assistant commit `e22fb304b27bdfe33c5b9ee8522c5796083ca799` using Git. Verified blob `b15da17b72f3b7bb848b048f312fce1e03255501` for `scripts/verify-repeated-dimensions.mjs` and `9f61478d6562b9fa631501d20cd183e64f137eb0` for `src/lib/occurrences.js`. Compare documented R3 behaviors with the source and test, and run a side-by-side probe in a temporary directory. Run the focused occurrences suite, workspace type-check, full Vitest, Vite build to a fresh temporary directory, frozen offline install in a separate workspace, template validation, 41 documentation tests, and whitespace and strip-list checks.
- Result: PASS
- Observation: The scoped T4 comparison passed. All 31 side-by-side assertions passed for sample-free expansion, labels and links, missing or duplicate occurrence indices, and invalid quantities. Fourteen applicable upstream-inspired synthetic cases expanded coverage to 34 occurrence tests and 433 application tests. QIA deliberately refuses to expand premeasured input until a reading has an identified occurrence, while upstream resizing retains the reading on the first row. QIA also keeps its stricter metadata validation and T3's explicit-unit capture. Legacy resize, renumber, placement, export, OCR, and cloud cases belong outside this initial expansion and completeness slice. No private source identifiers or fixtures were copied into QIA.

## E23

- Task: T5
- Timestamp: 3 December 2026, 12:52 ICT (UTC+07:00)
- Candidate: The E22 fingerprint on `develop` at `95b642d` matched before adding the new `samples.test.ts` suite.
- Environment: macOS arm64, Node 24.22.0, pnpm 11.8.0, Vitest 5.1.2.
- Procedure: Read the pinned QC Assistant source at `e22fb304b27bdfe33c5b9ee8522c5796083ca799`. Verified `scripts/verify-batch-samples.mjs` blob `bfba36d6fc597b52026b9c50513fecd59c887a50` and `src/lib/utils.js` blob `3b916c5d58e9e7fd144f7c8e863d81e89e31f22b`. Run `corepack pnpm test --no-cache --no-fsModuleCache packages/core/test/samples.test.ts` before implementing the three sample-entry functions.
- Result: FAIL
- Observation: Exit 1 with all 25 cases failing because QIA had no public clipboard or autofill functions. A follow-up focused test caught two layout bugs in the initial port, a leading empty TSV cell before a quoted value and a quoted CSV cell with an embedded newline. Both reproduce before the parser correction.

## E24

- Task: T5
- Timestamp: 3 December 2026, 12:55 ICT (UTC+07:00)
- Candidate: Uncommitted working tree on `develop` at `95b642d`. SHA-256 `fa3855020126f961734ea97dfabf3eb1dc768be839700746cde356b9319beedf` across 14 core files using the E8 path and NUL-byte procedure.
- Environment: macOS arm64, Node 24.22.0, pnpm 11.8.0, Vitest 5.1.2, Vite 7.3.8, Python 3.14.7.
- Procedure: Run `corepack pnpm typecheck`, `corepack pnpm test --no-cache --no-fsModuleCache`, `corepack pnpm build --outDir /tmp/qia-t5-e24-dist.hmv14y` with an empty build directory, template validation, documentation tests, and `git diff --check`. Scan changed core paths for whitespace and strip-list indicators and source files for forbidden imports. Run a clean `corepack pnpm install --frozen-lockfile --offline` in a temporary workspace with the pinned manifests and lockfile.
- Result: PASS
- Observation: All 460 application tests passed, including 27 sample-entry cases. Type-check, build, clean frozen offline install, and scans exited 0. Clipboard records preserve row and column positions, including quoted fields and interior blanks. Paste validates measurements using the same unit rules as inspection status and reports invalid cells by row ID and sample slot. Valid out-of-spec readings remain updates and produce `NG` when applied. Blank cells leave existing readings intact. Autofill preserves explicit readings including `0` and `NG`, except under its explicit overwrite flag. Duplicate or missing row IDs are skipped. Independent review is pending.

## E25

- Task: T5
- Timestamp: 3 December 2026, 12:56 ICT (UTC+07:00)
- Candidate: E24 on `develop` at `95b642d` with regressions for the independent review findings. The reviewer matched the E24 fingerprint before the regression edits.
- Environment: macOS arm64, Node 24.22.0, pnpm 11.8.0, Vitest 5.1.2.
- Procedure: Run `corepack pnpm test --no-cache --no-fsModuleCache packages/core/test/samples.test.ts` before fixing the review findings. Repeat for the tab-inside-quoted-CSV case before correcting delimiter inference.
- Result: FAIL
- Observation: The initial focused run exited 1 with four failures and 27 passes. A recoverably malformed quoted cell absorbed the valid cell after it in both CSV and TSV. Plain text `25,05 mm` split into two sample values. A large autofill did not stop. The follow-up regression also reproduced a tab inside a malformed CSV field incorrectly selecting TSV, with one failure and 31 passes.

## E26

- Task: T5
- Timestamp: 3 December 2026, 12:57 ICT (UTC+07:00)
- Candidate: Uncommitted working tree on `develop` at `95b642d`. SHA-256 `6a58182722436a6117ee1d503f40ca1aff06f37db76b38f0df02fd085b4eab59` across 14 core files using the E8 path and NUL-byte procedure.
- Environment: macOS arm64, Node 24.22.0, pnpm 11.8.0, Vitest 5.1.2, Vite 7.3.8, Python 3.14.7.
- Procedure: Run `corepack pnpm typecheck`, `corepack pnpm test --no-cache --no-fsModuleCache`, `corepack pnpm build --outDir /tmp/qia-t5-e26-dist.oftG6r` in a fresh build directory, template validation, documentation tests, and `git diff --check`. Scan changed core paths for whitespace and strip-list indicators and source files for forbidden imports. E24 verified a clean frozen install for the same manifests and lockfile.
- Result: PASS
- Observation: All 465 application tests passed, including 32 sample-entry cases. Type-check, build, documentation checks, and scans exited 0. A closed quoted cell with trailing junk is reported without consuming later cells. Tabs inside quotes do not choose the delimiter. A column of complete unit-tagged decimal-comma readings stays single-column, while callers can specify CSV, TSV, or a single column when they know the format. A bare unquoted comma with no unit remains CSV by default. Autofill throws `RangeError` when a request would check more than 100,000 eligible cells. Independent review of the updated candidate is pending.

## E27

- Task: T5
- Timestamp: 3 December 2026, 12:58 ICT (UTC+07:00)
- Candidate: E26 on `develop` at `95b642d` with three additional regressions. The E26 fingerprint matched before the tests were added.
- Environment: macOS arm64, Node 24.22.0, pnpm 11.8.0, Vitest 5.1.2.
- Procedure: Run `corepack pnpm test --no-cache --no-fsModuleCache packages/core/test/samples.test.ts` before correcting escaped quote and unit-marked column inference.
- Result: FAIL
- Observation: Exit 1 with three failures and 32 passes. An escaped quote pair in an unclosed field let a tab or comma create an unintended sample column. A malformed comma-bearing row in a column of unit-marked decimal-comma readings caused the valid readings in the other rows to split.

## E28

- Task: T5
- Timestamp: 3 December 2026, 12:59 ICT (UTC+07:00)
- Candidate: Uncommitted working tree on `develop` at `95b642d`. SHA-256 `e6cf745d092dc6c6c336b3472454eda36be7f93317d96a3a762bc6411ccf028f` across 14 core files using the E8 path and NUL-byte procedure.
- Environment: macOS arm64, Node 24.22.0, pnpm 11.8.0, Vitest 5.1.2, Vite 7.3.8, Python 3.14.7.
- Procedure: Run `corepack pnpm typecheck`, `corepack pnpm test --no-cache --no-fsModuleCache`, `corepack pnpm build --outDir /tmp/qia-t5-e28-dist.hMnB9H` in a fresh build directory, template validation, documentation tests, and `git diff --check`. Scan changed core paths for whitespace and strip-list indicators and source files for forbidden imports.
- Result: PASS
- Observation: All 468 application tests passed, including 35 sample-entry cases. Type-check, build, documentation checks, and scans exited 0. The parser keeps escaped quote pairs intact and reports an unclosed field without treating its ambiguous contents as new samples. Automatic format selection preserves a unit-tagged comma-decimal column even when one of its rows is malformed. Known CSV and TSV inputs can use their explicit delimiter. Autofill remains limited to 100,000 eligible cells per call. Independent review of E28 is pending.

## E29

- Task: T5
- Timestamp: 3 December 2026, 13:00 ICT (UTC+07:00)
- Candidate: A separate Codex reviewer matched the 14-file E28 SHA-256 `e6cf745d092dc6c6c336b3472454eda36be7f93317d96a3a762bc6411ccf028f` on `develop` at `95b642d`.
- Environment: macOS arm64, Node 24.22.0, pnpm 11.8.0, Vitest 5.1.2.
- Procedure: Run `corepack pnpm typecheck`, `corepack pnpm test --no-cache --no-fsModuleCache`, `git diff --check`, and core import, whitespace, and strip-indicator scans. Exercise the public API in a temporary Node harness with generated quoted CSV and TSV grids and targeted malformed input. Compare applicable cases against the pinned upstream helpers.
- Result: PASS
- Observation: R4 passed. The reviewer confirmed all 468 application tests, 6,912 generated quoted-grid checks, 30 targeted API assertions, and 23 applicable upstream comparisons. Malformed cells preserve valid neighbors and their positions, and autofill preserves explicit readings unless overwrite is requested. Known CSV carrying ambiguous unquoted comma-decimal text can specify its delimiter. No blocker remained under the documented format rules.

## E30

- Task: T6
- Timestamp: 3 December 2026, 13:05 ICT (UTC+07:00)
- Candidate: E28 core on `develop` at `95b642d` with the synthetic balloon geometry suite.
- Environment: macOS arm64, Node 24.22.0, pnpm 11.8.0 and Vitest 5.1.2.
- Procedure: From the repository root, run `corepack pnpm test --no-cache --no-fsModuleCache packages/core/test/balloons.test.ts` before implementing geometry. Verify the upstream rotation script at `e22fb30` through the read-only archive.
- Result: FAIL
- Observation: All 14 cases initially failed because the core had no balloon geometry API. Subsequent focused tests reproduced a rounded nonorthogonal angle and avoidable cancellation on an extremely tall page. These cases were fixed before the final independent check.

## E31

- Task: T6
- Timestamp: 3 December 2026, 13:11 ICT (UTC+07:00)
- Candidate: Scoped T6 paths and contents SHA-256 `8a1041a8f0e579e145f93a6c259c491917ff0e0d6a44685b2d650ff4abe59c3f` on `develop` at `95b642d`. Paths are the two `packages/core/src/balloons/` modules and `packages/core/test/balloons.test.ts` in lexical order, with the E8 NUL-byte procedure.
- Environment: macOS arm64, Node 24.22.0, pnpm 11.8.0 and Vitest 5.1.2.
- Procedure: Run the balloon tests, workspace type-check, and an independent synthetic comparison across all four cardinal rotations. Compare normalized coordinates and inverses in both directions, leaders and target positions, clipping, and rejected invalid inputs. Check the pure portions of `verify-drawing-rotation.mjs` at `e22fb30`.
- Result: PASS
- Observation: The independent reviewer matched the scoped fingerprint and passed 32,077 direct assertions. Maximum mapped error was 0 points on the direct comparison grid and maximum inverse error was approximately 9.992e-16 normalized units. The 16 balloon tests passed, including offset CropBoxes, cardinal rotations, inverse clamping, and nonrepresentable bounds. The port retains full floating-point precision, supports nonzero CropBox origins, rejects nonorthogonal input, and returns arrow vertices for callers to render. Snapshot serialization and PDF export still need their own workflow checks.

## E32

- Task: T1
- Timestamp: 3 December 2026, 13:12 ICT (UTC+07:00)
- Candidate: Uncommitted 19-path core snapshot SHA-256 `084e299b2b70d1af2de8a0e6e16e943d4285b225e85a0d362ee0bd62546e6559` on `develop` at `95b642d`, using the E8 procedure.
- Environment: macOS arm64, Node 24.22.0, pnpm 11.8.0 and TypeScript 7.0.2.
- Procedure: Run `corepack pnpm typecheck` and `corepack pnpm exec tsc --noEmit --skipLibCheck --target ES2022 --module ESNext --moduleResolution Bundler --strict packages/core/test/characteristic.test.ts`. Scan imports under core and independently compile a consumer that reads the schema version after occurrence expansion and rotates the resulting rows.
- Result: PASS
- Observation: The separate reviewer matched the candidate and confirmed the shared model compiles through capture, creation, expansion, rotation, paste, and status. Version 1 survives occurrence expansion in the runtime object and in TypeScript. Inspection projections still accept minimal rows, and the factory supplies versioned geometry and sample defaults with a caller-generated ID. Only relative imports appear in core.

## E33

- Task: T7
- Timestamp: 3 December 2026, 13:13 ICT (UTC+07:00)
- Candidate: Same 19-path core snapshot as [E32](#e32). The independently reviewed core is uncommitted on `develop` at `95b642d`.
- Environment: macOS arm64, Node 24.22.0, pnpm 11.8.0, Vite 7.3.8, Vitest 5.1.2, and Python 3.14.7.
- Procedure: Run workspace type-check, full Vitest with `--no-cache --no-fsModuleCache`, frozen offline install in a fresh temporary workspace, and `corepack pnpm build` to a fresh temporary directory. Run template and documentation tests, `git diff --check`, and the core scans. Independently exercise dual-unit capture, versioned row creation, expansion, rotation, paste, autofill, and status together against synthetic inputs.
- Result: PASS
- Observation: R1 and R2 retained [E16](#e16), R3 retained [E21](#e21) and its applicable source comparison in [E22](#e22), R4 retained [E29](#e29), and R5 and R6 passed [E31](#e31) and [E32](#e32). The separate reviewer checked 69 cross-core assertions, including sample preservation, stable geometry, malformed input and `OPEN`, `PASS`, and `FAIL` rollups. All 486 application tests and 41 documentation tests passed, along with type-check, build, frozen install, and scans. The generated offline inspection PDF has a rotated, cropped second page. Production browser use, saved project recovery, and PDF and workbook artifacts are separate M2 acceptance checks.
