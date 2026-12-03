# Local inspection tasks

## T1

- Outcome: Open and navigate a local PDF in the browser.
- Requirements: [R1](requirements.md#r1)
- Depends on: none
- Owner: Codex writer
- Scope: PDF loader, canvas rendering, preview controls, and synthetic fixture. M1 acceptance gates product use.
- Acceptance: Both synthetic pages draw at the expected crop and rotation and an invalid file preserves the active drawing.
- Check: `corepack pnpm typecheck`, `corepack pnpm build`, and `node scripts/verify-drawing-browser.mjs` using Playwright with the local server running.
- Verification state: PASS
- Evidence: [E7 production browser verification](activity.md#e7)
- Issue: UNLINKED

## T2

- Outcome: Place and inspect characteristics in the drawing workspace.
- Requirements: [R2](requirements.md#r2)
- Depends on: T1
- Owner: Codex writer
- Scope: Balloon interaction, characteristics table and samples. Excludes auto-capture.
- Acceptance: Pointer and keyboard placement, one row per stable balloon label, placement through all four rotations, corrupt-file recovery, and verified `OPEN`, `OK`, and `NG` rows with `OPEN`, `PASS`, and `FAIL` drawing verdicts.
- Check: Build with `corepack pnpm build` and run `node scripts/verify-drawing-browser.mjs` using Playwright against the local production build. Run the workspace test suite.
- Verification state: PASS
- Evidence: [E9 production browser verification](activity.md#e9)
- Issue: UNLINKED

## T3

- Outcome: Reopen inspections from browser storage or a portable project file.
- Requirements: [R3](requirements.md#r3)
- Depends on: T2
- Owner: Codex writer and independent reviewer
- Scope: Versioned project exchange and atomic local save. Excludes sync.
- Acceptance: Offline reopen and portable round trip restore positions and measurements. A failed write preserves the previous snapshot. A damaged archive leaves the active and saved inspection intact.
- Check: Build with `corepack pnpm build` and run `node scripts/verify-project-browser.mjs` with Playwright. Run the workspace suite and the T1 and T2 browser regression.
- Verification state: PASS
- Evidence: [E18 independent project-file review](activity.md#e18) and [E17 checksum regression](activity.md#e17)
- Issue: UNLINKED

## T4

- Outcome: Download the ballooned PDF and basic inspection workbook.
- Requirements: [R4](requirements.md#r4)
- Depends on: T2
- Owner: Codex writer and independent reviewer
- Scope: Local artifact generation and readback. Excludes AS9102 and customer templates.
- Acceptance: PDF and workbook agree with the current drawing and measurements, including on a rotated page.
- Check: Run `node scripts/verify-project-browser.mjs` against the production build. Read the downloaded PDF and XLSX back and check geometry, labels, verdicts, input formatting, and missing readings. Verify export cancellation and recovery.
- Verification state: PASS
- Evidence: [E19 independent export review](activity.md#e19) and [E15 Microsoft Excel compatibility](activity.md#e15)
- Issue: UNLINKED

## T5

- Outcome: Verify the offline inspection workflow through both exports.
- Requirements: [R5](requirements.md#r5)
- Depends on: T3, T4
- Owner: Codex coordinator and independent reviewer
- Scope: Production browser and artifact evidence.
- Acceptance: External requests are blocked throughout the completed workflow.
- Check: Run `node scripts/verify-project-browser.mjs` with Playwright against the production build and run the T1 and T2 browser regression. Monitor HTTP requests during offline operation and check both exports after browser relaunch.
- Verification state: PASS
- Evidence: [E20 final offline verification](activity.md#e20)
- Issue: UNLINKED
