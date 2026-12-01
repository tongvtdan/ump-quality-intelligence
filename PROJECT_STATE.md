# Handoff for unfinished work

Update this record when another session needs to continue. A finished one-step change can use the normal review response. Link detailed attempts in the active feature or issue.

| Field | Current work |
| --- | --- |
| Updated / environment | 2 December 2026, Dan's Mac, local QIA checkout |
| Goal and authorized scope | Align QIA documentation and validator fixtures, audit the QC Assistant baseline read-only, and prepare a sanitized local candidate. Dan's confirmation is required for a push, issue, or PR. |
| Active task and writer | QIA documentation and source hygiene cleanup. Codex wrote and checked the local changes. |
| Candidate | This sanitized documentation snapshot is based directly on `main` at `743e553`. |
| Changed / decided | Aligned naming and milestones, replaced the starter examples with a hypothetical QIA local-reopen scenario, removed known private source references and the absolute checkout path, and documented human ownership of branch creation. |
| Evidence | Checked QC Assistant `e22fb30` using Git's tracked tree and package metadata. A targeted scan of the original setup history found private source labels, so the sanitized snapshot uses the clean `main` base. Documentation validation and all 40 validator tests passed. |
| Blocker or decision | Dan's stack decision is needed to start the M0 workspace. The project file format is a separate M2 decision. |
| Next action | Confirm the proposed stack so the M0 workspace layout, runtime, and first CI checks can be specified. Run the full release scan on the candidate selected for publication. |

**Resume prompt.** Read [AGENTS.md](AGENTS.md), the [roadmap](SPEC.md#roadmap), and the [architecture proposal](docs/architecture/overview.md). Compare the branch, HEAD, and working-tree diff with this record. Recheck affected evidence if they differ. Work from Dan's actual stack decision when preparing the M0 workspace task. Success for the task is a proposed workspace with an install command, one real validation command, and a matching CI job.

## Open decisions

| # | Decision | Recommendation | Why it matters |
| --- | --- | --- | --- |
| 1 | **Short name and prefix.** QIA (Quality Intelligence Assistant). Quote Intelligence stays UQI. | **Decided.** Chat and issue prefix is `QIA-NN`, confirmed by Dan on 1 December 2026 ("QIA-NN is ok"). | Done. |
| 2 | **License.** | **Decided: MIT** (Dan, 1 December 2026). `LICENSE` committed. | Done. |
| 3 | **Ownership of ported code.** | **Confirmed by Dan, 1 December 2026:** it is his code. | Porting may start at M1 once the strip list is applied. |
| 4 | **Tracker.** [GitHub Project #17](https://github.com/users/tongvtdan/projects/17). | **Confirmed by Dan, 1 December 2026.** Status field options still unread. | Read the options before creating issues. |
| 5 | **Stack.** TypeScript, pnpm monorepo, React, Vitest, Playwright. | Accept, with the spreadsheet library decided by spike. [Architecture](docs/architecture/overview.md) | Blocks M0 workspace setup. |
| 6 | **Project file format** (`.qiproj`). | Accept a zip of JSON plus the original PDF. | Blocks local persistence design. |
| 7 | **Hosting and support model.** Pure open-source, or a hosted edition later. | Defer. Start pure open-source, local-first. | Affects license choice if a hosted edition is planned. |
| 8 | **Security and conduct contacts.** | **Decided:** hello@dantino.vn for both. | Done. |
| 9 | **UQI README line** saying QC Assistant is a separate product. | Update it in the UQI repository when this product is announced. Not changed here. | Ecosystem consistency. |
| 10 | **Real FAI reviewer.** Who checks real exports for submission readiness. | Find at least one practicing quality engineer before M3. | The PRD fidelity target needs outside validation. |
