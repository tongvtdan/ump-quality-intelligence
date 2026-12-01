# Project instructions

All coding agents use this file. Before editing a subdirectory, read the applicable scoped AGENTS.md files from the root to the target. The nearest guide supplies local placement and command details. The first-run guide in [PROJECT_SETUP.md](PROJECT_SETUP.md) was completed on 1 December 2026 and remains the template for reconfiguring a project.

## Project facts

| Field | Value |
| --- | --- |
| Code source and implementation root | `https://github.com/tongvtdan/ump-quality-intelligence.git`, at the root of this checkout. Application code lives under `apps/` and `packages/`. |
| Current PRD or brief | [PRD.md](PRD.md). Execution roadmap in [SPEC.md](SPEC.md). |
| Purpose and user | UMP Quality Intelligence Assistant (QIA) is an open-source, local-first drawing ballooning and FAI report builder for quality engineers and small manufacturers. It is a fresh rewrite of the private QC Assistant app and a member of the UMP ecosystem next to Quote Intelligence. Owner: Dan Tong. |
| Stack and runtime versions | Approved: strict TypeScript, React 19, Vite, pnpm workspace, Vitest, and Playwright for the first browser workflow. Use Node.js 24.22.0 and pnpm 11.8.0 through Corepack. See the [architecture](docs/architecture/overview.md). Documentation checks need Python 3 only. |
| Implementation and test locations | Browser shell in `apps/web`, pure logic and tests in `packages/core`, and test data in `fixtures/synthetic`. Export and capture/OCR packages are planned. |
| Data or interface boundaries | Default mode is offline and client-side. Optional cloud sync (Supabase) is a separate adapter that loads only when a project is shared. Exchange with Quote Intelligence is by versioned JSON files ([integration notes](docs/ecosystem-integration.md)). |
| Constraints | Open source: no private data, secrets, customer drawings, customer templates, or internal org references in the repo ([hygiene](docs/open-source-hygiene.md)). Licensed MIT (see `LICENSE`). Do not change the license or add per-file license headers without Dan's approval. Do not push, open issues, or open PRs without Dan's confirmation. The read-only sources are the QC Assistant checkout and the `ump-quote-intelligence` repository. |

## Commands

Run the workspace commands from the repository root.

| Operation | Working directory | Command |
| --- | --- | --- |
| Install | `.` | `corepack pnpm install --frozen-lockfile` |
| Type-check | `.` | `corepack pnpm typecheck` |
| Application tests | `.` | `corepack pnpm test` |
| Documentation checks | `.` | `python3 scripts/validate_template.py` and `python3 -m unittest discover -s tests -v` |
| Run locally | `.` | `corepack pnpm dev` |
| Build | `.` | `corepack pnpm build` |

## Product rules

These come from QC Assistant and are non-negotiable unless Dan changes them in the PRD.

- Keep inspection math conservative. If limits are missing or cannot be parsed, status is `OPEN`, never `OK`.
- The default workflow works fully offline with no login. Local mode makes no network request. Cloud is opt-in per project.
- Inspection math, parsing, units, and balloon geometry live in a pure package with no DOM, React, or network imports.
- Balloons store normalized `0..1` coordinates and map faithfully to PDF points at every rotation and page size.
- Any change to math, export, or balloon positioning is verified against edge cases before it is called done.
- Do not add a dependency without recording its license and size impact. Allowed licenses: MIT, ISC, BSD, Apache-2.0. Ask before adding anything else.
- Port from QC Assistant only through the [reuse map](docs/reference/reuse-map.md), with its tests, one slice at a time, after clearing the [strip list](docs/open-source-hygiene.md#strip-list).
- Fixtures are synthetic. Never commit a real drawing, customer template, or measurement data.

## Working agreements

- Identify the observable outcome, scope, and acceptance check. Trace the owning code and its callers. Preserve existing user changes and follow the project's patterns.
- For a bug, reproduce the symptom before choosing a fix. For an agreed change, implement the smallest verifiable slice. Use [the workflow](WORKFLOW.md) for verification, review, and protected actions.
- Use the local request or linked issue for a small task. Open the [feature contract](docs/specs/README.md) for dependent work, and [UI guidance](DESIGN.md) for a visual change.
- Investigations and reviews are read-only unless the request also authorizes changes. Keep one writer per shared artifact. Commits, external writes, delegation, merges, and releases follow the authority of the task and project protections.
- Agents may only recommend a branch name and base. Branch creation is human-owned, including local, remote, and temporary branches and branches created through worktree commands. Follow the [branch ownership rule](WORKFLOW.md#branch-ownership).
- Push back on work that does not improve trust, export fidelity, or time to first report. Examples of weak work: settings screens before the core workflow, AI auto-ballooning before the math is proven, cloud sync before local mode is solid.

## End-of-turn summary and next prompt

Close each completed project turn with these sections:

1. **Summary.** State the outcome, what changed, and the checks and results. Include the branch or commit when relevant and call out any blockers or pending checks.
2. **Recommended next step.** Pick one concrete task from the current work or roadmap and briefly explain why it comes next. If the project has no useful follow-up, say so.
3. **Prompt for the next turn.** Give Dan a short, copy-ready prompt for that task. Include the project context needed to start, the scope, and how to verify success. Use a blockquote for the prompt. If a decision or approval is pending, ask for it in the prompt and keep protected actions subject to the existing workflow.

When work must carry over, update the [project state](PROJECT_STATE.md) with the evidence and resume prompt. Keep secrets and private data out of the summary and prompt.
