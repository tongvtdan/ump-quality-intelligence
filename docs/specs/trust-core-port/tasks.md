# Trust core port tasks

Task contracts for the remaining M1 slices. Each task records its verification state and issue reference. Owner names are recommendations and do not authorize spawning agents.

## T1

- Outcome: Typed, versioned characteristic model.
- Requirements: [R6](requirements.md#r6)
- Depends on: none
- Owner: Claude (writer), Codex (reviewer)
- Scope: `packages/core/src/model/` and exports. Excludes UI types.
- Acceptance: Model carries a schema version and compiles. No forbidden imports in core.
- Check: `corepack pnpm typecheck` and an import scan of `packages/core/src`.
- Verification state: PASS
- Evidence: [E32 independent verification](activity.md#e32).
- Issue: UNLINKED

## T2

- Outcome: Unit conversion, DMS angles, and dual-dimension consistency.
- Requirements: [R1](requirements.md#r1)
- Depends on: none
- Owner: Codex (writer), Claude (reviewer)
- Scope: `packages/core/src/units/` and reuse of the existing inspection tolerance grammar. Full drawing-text parsing belongs to T3.
- Acceptance: Exact conversions and boundary angles pass. An inconsistent dual dimension is rejected. Tolerance conversion preserves signs and limits within rounding, and rejects unreadable tolerance syntax.
- Check: `corepack pnpm test` with the converted unit suites.
- Verification state: PASS
- Evidence: [E4 independent review](activity.md#e4) for E3 snapshot `781431a7e62e`, including the nonblocking overflow finding.
- Issue: UNLINKED

## T3

- Outcome: Dimension and tolerance parsing with explicit failure results.
- Requirements: [R1](requirements.md#r1), [R2](requirements.md#r2)
- Depends on: T2
- Owner: Codex (writer), Claude (reviewer)
- Scope: `packages/core/src/parsing/`. Excludes OCR and text-item geometry.
- Acceptance: Bilateral, unilateral, MAX, MIN, prefix, and malformed cases pass. Failures leave status OPEN.
- Check: `corepack pnpm test` with the converted parsing suite.
- Verification state: PASS
- Evidence: [E15 local verification](activity.md#e15) and [E16 independent review](activity.md#e16). R1 and R2 pass on the E15 fingerprint.
- Issue: [QIA-03](https://github.com/tongvtdan/ump-quality-intelligence/issues/3)

## T4

- Outcome: Repeated-dimension expansion and linked occurrence completeness.
- Requirements: [R3](requirements.md#r3)
- Depends on: T2, T3
- Owner: Codex (writer), Claude (reviewer)
- Scope: `packages/core/src/occurrences/`. Excludes UI.
- Acceptance: `3X` at index 5 yields 5.1 to 5.3. Conflicting metadata gives OPEN.
- Check: `corepack pnpm test` with the converted occurrences suite.
- Verification state: PASS
- Evidence: [E21 independent review](activity.md#e21) passed R3 on the production implementation. [E22](activity.md#e22) passes the scoped upstream comparison and records the additional synthetic tests and intentional differences.
- Issue: UNLINKED

## T5

- Outcome: Clipboard grid parsing and auto-fill sample updates.
- Requirements: [R4](requirements.md#r4)
- Depends on: T2
- Owner: Codex (writer), Claude (reviewer)
- Scope: `packages/core/src/samples/`. Excludes grid UI.
- Acceptance: Malformed cells are reported and valid cells apply. Auto-fill keeps explicit samples.
- Check: `corepack pnpm test` with the converted samples suite.
- Verification state: PASS
- Evidence: [E28 local verification](activity.md#e28) and [E29 independent review](activity.md#e29) pass R4 on the reviewed fingerprint.
- Issue: UNLINKED

## T6

- Outcome: Balloon geometry with faithful mapping at every rotation.
- Requirements: [R5](requirements.md#r5)
- Depends on: none
- Owner: Claude (writer), Codex (reviewer)
- Scope: `packages/core/src/balloons/`. Excludes PDF rendering.
- Acceptance: Mapping lands within 1e-9 at 0, 90, 180, and 270 degrees and round trips.
- Check: `corepack pnpm test` with the rotation suite and property test.
- Verification state: PASS
- Evidence: [E31 independent verification](activity.md#e31).
- Issue: UNLINKED

## T7

- Outcome: Adversarial boundary pass and independent review packet for the wave.
- Requirements: [R1](requirements.md#r1), [R2](requirements.md#r2), [R3](requirements.md#r3), [R4](requirements.md#r4), [R5](requirements.md#r5), [R6](requirements.md#r6)
- Depends on: T1, T2, T3, T4, T5, T6
- Owner: Grok (edge-case tests, read-only), Claude (coordinator)
- Scope: Test and fixture additions under `packages/core/test` and `fixtures/synthetic`. Excludes production code.
- Acceptance: Each requirement has a PASS, FAIL, or PENDING verdict with evidence. Unavailable review stays PENDING.
- Check: Run all workspace and documentation checks and return the review packet.
- Verification state: PASS
- Evidence: [E33 independent verification](activity.md#e33).
- Issue: UNLINKED
