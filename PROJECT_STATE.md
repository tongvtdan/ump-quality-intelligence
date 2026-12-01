# Handoff for unfinished work

Update this record when another session needs to continue. A finished one-step change can use the normal review response. Link detailed attempts in the active feature or issue.

| Field | Current work |
| --- | --- |
| Updated / environment | 1 December 2026, Dan's Mac, local QIA checkout |
| Goal and authorized scope | Record Dan's stack approval and set up the M0 workspace, build, tests, and application CI. External writes require Dan's confirmation. |
| Active task and writer | M0 foundation. Codex implemented and self-reviewed the local workspace changes. |
| Candidate | M0 foundation on `develop`, based on `c4ec726`. |
| Changed / decided | Dan approved strict TypeScript, pnpm, React 19, Vite, Vitest, and Playwright. M0 includes a web shell, separate pure core, synthetic inspection cases, a frozen lockfile, and CI commands. Playwright is planned for the first browser workflow. |
| Evidence | On macOS arm64 with Node 24.22.0 and pnpm 11.8.0, a fresh workspace copy passed frozen installation from a populated store, `corepack pnpm typecheck`, `corepack pnpm test` (1 fixture coverage test), and `corepack pnpm build`. This fixture check verifies status coverage. M1 will verify the calculations. |
| Browser and docs | Chrome rendered the shell through `corepack pnpm dev` and Vite's production preview. `python3 scripts/validate_template.py`, `python3 -m unittest discover -s tests -v` (41 tests), and `git diff --check` passed. |
| Pending | First hosted application CI run. The `.qiproj` format is a separate M2 decision. |
| Next action | Start M1 with limits and status in `packages/core` using the [reuse map](docs/reference/reuse-map.md) and synthetic cases. Verify that missing limits and incomplete in-spec samples remain `OPEN`, a complete boundary sample is `OK`, and out-of-limit samples are `NG`. |

**Resume prompt.** Read [AGENTS.md](AGENTS.md), the [roadmap](SPEC.md#roadmap), and the [architecture](docs/architecture/overview.md). Compare the branch, HEAD, and working-tree diff with this record. Recheck affected evidence if they differ. For M1, check the strip list before porting code or tests from the read-only source. Get a second reviewer for inspection math as required by [WORKFLOW.md](WORKFLOW.md).

## Open decisions

| # | Decision | Recommendation | Why it matters |
| --- | --- | --- | --- |
| 1 | **Short name and prefix.** QIA (Quality Intelligence Assistant). Quote Intelligence stays UQI. | **Decided.** Chat and issue prefix is `QIA-NN`, confirmed by Dan on 1 December 2026 ("QIA-NN is ok"). | Done. |
| 2 | **License.** | **Decided: MIT** (Dan, 1 December 2026). `LICENSE` committed. | Done. |
| 3 | **Ownership of ported code.** | **Confirmed by Dan, 1 December 2026:** it is his code. | Porting may start at M1 once the strip list is applied. |
| 4 | **Tracker.** [GitHub Project #17](https://github.com/users/tongvtdan/projects/17). | **Confirmed by Dan, 1 December 2026.** Status field options still unread. | Read the options before creating issues. |
| 5 | **Stack.** TypeScript, pnpm monorepo, React 19, Vite, Vitest, Playwright. | **Approved by Dan on 1 December 2026.** [Architecture](docs/architecture/overview.md) | Spreadsheet library remains a separate spike. |
| 6 | **Project file format** (`.qiproj`). | Accept a zip of JSON plus the original PDF. | Blocks local persistence design. |
| 7 | **Hosting and support model.** Pure open-source, or a hosted edition later. | Defer. Start pure open-source, local-first. | Affects license choice if a hosted edition is planned. |
| 8 | **Security and conduct contacts.** | **Decided:** hello@dantino.vn for both. | Done. |
| 9 | **UQI README line** saying QC Assistant is a separate product. | Update it in the UQI repository when this product is announced. Not changed here. | Ecosystem consistency. |
| 10 | **Real FAI reviewer.** Who checks real exports for submission readiness. | Find at least one practicing quality engineer before M3. | The PRD fidelity target needs outside validation. |
