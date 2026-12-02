# Handoff for unfinished work

Update this record when another session needs to continue. A finished one-step change can use the normal review response. Link detailed attempts in the active feature or issue.

## Active handoff

2 December 2026, local macOS arm64. The reviewed QIA [T2 units](docs/specs/trust-core-port/tasks.md#t2) are in commit `9eac577d7239f143e8578cbae54db034abee9fc6` on local `develop` and `feature/m1-units` for [QIA-02](https://github.com/tongvtdan/ump-quality-intelligence/issues/2). The committed code and tests match snapshot `781431a7e62e`. The [E4 review](docs/specs/trust-core-port/activity.md#e4) closed all four tolerance findings and cleared the review gate for [T3 dimension parsing](docs/specs/trust-core-port/tasks.md#t3).

On Node 24.22.0 and pnpm 11.8.0, type-check, 298 application tests, Vite build, template validation, 41 documentation tests, and `git diff --check` passed. The review recorded a nonblocking P3 finding. An extreme direct linear conversion can return `Infinity`, and the resulting inspection row stays `OPEN`.

The first hosted application CI run passed on [draft PR #4](https://github.com/tongvtdan/ump-quality-intelligence/pull/4) for [QIA-01](https://github.com/tongvtdan/ump-quality-intelligence/issues/1). The PR targets `main` from `develop` at `11625986dcd9fb0ee8090d86363afa2e5e35de57`. The hosted job checked out proposed merge SHA `b99a9cc7432bf9970024415689bbf7d003cb2c95`. Both [lint-test-build](https://github.com/tongvtdan/ump-quality-intelligence/actions/runs/46837357780) and [template validation](https://github.com/tongvtdan/ump-quality-intelligence/actions/runs/46837357628) passed.

The hosted result is recorded in QIA-01. Dan authorized a local merge and reserved the push. Local `develop` fast-forwarded from `1162598` to reviewed commit `9eac577` and is one commit ahead of `origin/develop`. Dan will push `develop` when ready.

**Resume prompt.** After Dan pushes local `develop`, verify GitHub has reviewed QIA-02 commit `9eac577`. Verify draft PR #4 picked up the new head and report the hosted checks for that head. Keep the PR in draft.

## GitHub tracker handoff

2 December 2026. [Project #17](https://github.com/users/tongvtdan/projects/17) tracks three open issues. [QIA-01](https://github.com/tongvtdan/ump-quality-intelligence/issues/1) is `Ready`, [QIA-02](https://github.com/tongvtdan/ump-quality-intelligence/issues/2) is `In progress`, and [QIA-03](https://github.com/tongvtdan/ump-quality-intelligence/issues/3) is `Ready`. The board statuses were applied on GitHub and verified with `gh project item-list 17 --owner tongvtdan --format json`.

## Previous handoff

| Field | Current work |
| --- | --- |
| Updated / environment | 1 December 2026, local QIA checkout on macOS arm64 with Node 24.22.0 and pnpm 11.8.0 |
| Goal and authorized scope | Correct the four review findings in the local M1 limits and status slice, add synthetic regressions, run workspace checks, and obtain a second review. Follow the [reuse map](docs/reference/reuse-map.md) and [strip list](docs/open-source-hygiene.md#strip-list). |
| Active task and writer | M1 limits and status. The coordinating Codex agent corrected the implementation, ran verification, and owns this record. |
| Candidate | M1 limits and status on `develop`, based on [`1404266`](https://github.com/tongvtdan/ump-quality-intelligence/commit/1404266ada5dd35bcfc6ca54512570c18f54704d). Core and synthetic fixture snapshot SHA-256 begins `4b82f4ed1567`. |
| Changed / decided | Tolerance magnitudes reject radius and diameter prefixes. Sample parsing uses the specification's unit context. Angular calculations retain decimal arcseconds until the result is converted to degrees. Drawing rollup requires consistent quantity and expansion metadata across each repeated group. See [limits](packages/core/src/inspection/limits.ts), [occurrences](packages/core/src/occurrences/completeness.ts), and the [regressions](packages/core/test/inspection.test.ts). |
| Evidence | On 1 December 2026 the new synthetic cases reproduced all four findings on the baseline. From the repo root, `corepack pnpm typecheck`, `corepack pnpm test` (179 passed), and `corepack pnpm build` exited 0 on the corrected candidate. [Acceptance fixtures](fixtures/synthetic/inspection-limits.json) passed for missing limits `OPEN`, incomplete in-spec samples `OPEN`, a complete sample at the limit `OK`, and an out-of-limit sample `NG`. Exact lower and upper angular boundaries returned `OK`, and readings just below or above returned `NG`. |
| Documentation | `python3 scripts/validate_template.py`, `python3 -m unittest discover -s tests -v` (41 tests), and `git diff --check` passed from the repo root. |
| Second review | **PASS.** A separate Codex reviewer verified snapshot `4b82f4ed1567` on Node 24.22.0. All four findings on baseline snapshot `1d89cdac405d` were closed. The reviewer passed 23 focused assertions and 4,124 generated pairs at and just above angular boundaries, and checked provenance, the strip list, and core imports. |
| Precision | Limits and samples ultimately compare as JavaScript `Number` values. At a 1e-15 arcsecond delta the reviewer confirmed that a reading can round to the same value as its boundary. |
| Pending | First hosted application CI run. |
| Next action | Verify the GitHub target and CI triggers before requesting approval to publish the reviewed slice. |

### Findings on the original candidate

| Severity | Synthetic check | Expected | Observed |
| --- | --- | --- | --- |
| P1 | [Tolerance parsing](packages/core/src/inspection/limits.ts) with nominal `25` mm, tolerance `±R0.1`, and sample `25` | `OPEN`. The radius prefix belongs on a nominal dimension. | `OK` with calculated limits `24.9` and `25.1`. |
| P1 | [Angular sample parsing](packages/core/src/units/angles.ts) with nominal `0° 1'`, tolerance `+8.21"`, and sample `0° 1' 8.21"` | `OK`. The sample is exactly at the upper limit. | `NG`. The computed upper limit was `0.01894722222222222°` and the sample parsed as `0.018947222222222223°`. |
| P1 | [Reading unit check](packages/core/src/inspection/status.ts) with bare nominal `25`, tolerance `0.13`, and sample `25°` | `NG`. The specification supplies no angular unit. | `OK`. The sample supplied its own angular context and was compared numerically against the limits. |
| P2 | [Occurrence rollup](packages/core/src/occurrences/completeness.ts) for two passing rows in one group. Index `1` has quantity `2` and is expanded. Index `2` has quantity `1` and is unexpanded. | Drawing `OPEN` because the occurrence metadata conflicts. | Drawing `PASS`. The second row counted toward completion despite its conflicting metadata. |

**Resume prompt.** Prepare a read-only preflight for QIA’s first hosted application CI run. Identify the reviewed M1 commit on `develop`, verify the GitHub target and CI triggers, and report the publication steps that require Dan’s approval under [WORKFLOW.md](WORKFLOW.md).

## Open decisions

| # | Decision | Recommendation | Why it matters |
| --- | --- | --- | --- |
| 1 | **Short name and prefix.** QIA (Quality Intelligence Assistant). Quote Intelligence stays UQI. | **Decided.** Chat and issue prefix is `QIA-NN`, confirmed by Dan on 1 December 2026 ("QIA-NN is ok"). | Done. |
| 2 | **License.** | **Decided: MIT** (Dan, 1 December 2026). `LICENSE` committed. | Done. |
| 3 | **Ownership of ported code.** | **Confirmed by Dan, 1 December 2026:** it is his code. | Porting may start at M1 once the strip list is applied. |
| 4 | **Tracker.** [GitHub Project #17](https://github.com/users/tongvtdan/projects/17). | **Confirmed by Dan, 1 December 2026.** Verified Status options are `Backlog`, `Ready`, `In progress`, `In review`, and `Done`. | Board statuses verified for the three open issues. |
| 5 | **Stack.** TypeScript, pnpm monorepo, React 19, Vite, Vitest, Playwright. | **Approved by Dan on 1 December 2026.** [Architecture](docs/architecture/overview.md) | Spreadsheet library remains a separate spike. |
| 6 | **Project file format** (`.qiproj`). | Accept a zip of JSON plus the original PDF. | Blocks local persistence design. |
| 7 | **Hosting and support model.** Pure open-source, or a hosted edition later. | Defer. Start pure open-source, local-first. | Affects license choice if a hosted edition is planned. |
| 8 | **Security and conduct contacts.** | **Decided:** hello@dantino.vn for both. | Done. |
| 9 | **UQI README line** saying QC Assistant is a separate product. | Update it in the UQI repository when this product is announced. Not changed here. | Ecosystem consistency. |
| 10 | **Real FAI reviewer.** Who checks real exports for submission readiness. | Find at least one practicing quality engineer before M3. | The PRD fidelity target needs outside validation. |
