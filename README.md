# UMP Quality Intelligence Assistant (QIA)

Open-source, local-first drawing ballooning and first article inspection (FAI) report builder for quality engineers. Upload a drawing PDF, place numbered balloons, record measurements with automatic pass/fail, and export a ballooned PDF plus an Excel inspection workbook (AS9102 layout or your customer's own template).

Part of the UMP ecosystem, alongside [Quote Intelligence](docs/ecosystem-integration.md).

> **Status: M0 foundation.** The workspace includes a minimal browser shell, a pure TypeScript core, and synthetic test data. M1 starts with inspection limits and status. See the [roadmap](SPEC.md#roadmap) and [project state](PROJECT_STATE.md).

## What it will do

- **Local by default.** No login. Drawings stay on your device. Cloud sync is optional and per project.
- **Numbers you can verify.** Limits and status come from open, tested code. Unknown limits give `OPEN`, never `OK`.
- **Reports customers accept.** AS9102 forms 1 to 3, or fill your own customer `.xlsx` template.
- **Fast capture.** Click to balloon, capture text from the PDF, OCR for raster drawings, repeated dimensions like `3X Ø10` expand into `5.1`, `5.2`, `5.3`.

Read the [product requirements](PRD.md) for the full scope and non-goals.

## Documentation map

| If you want to… | Read |
| --- | --- |
| Understand the product and its limits | [PRD](PRD.md) |
| See milestones and what is next | [SPEC and roadmap](SPEC.md) |
| See the stack and technical design | [Architecture overview](docs/architecture/overview.md) |
| See what is reused from QC Assistant, and how | [Review](docs/reference/qc-assistant-review.md) and [reuse map](docs/reference/reuse-map.md) |
| See how it fits with Quote Intelligence | [Ecosystem integration](docs/ecosystem-integration.md) |
| Check licenses, private data, and release readiness | [Open-source hygiene](docs/open-source-hygiene.md) |
| Contribute | [CONTRIBUTING](CONTRIBUTING.md), [Code of Conduct](CODE_OF_CONDUCT.md) |
| Report a vulnerability | [SECURITY](SECURITY.md) |
| Know the current state and open decisions | [PROJECT_STATE](PROJECT_STATE.md) |

## Working with coding agents

Codex reads [AGENTS.md](AGENTS.md) directly. [Claude Code](CLAUDE.md) and [Gemini CLI](GEMINI.md) import it. Follow [the workflow](WORKFLOW.md) for issues, verification, and review. Other guides:

| When | Read |
| --- | --- |
| Starting Codex or checking its instruction scope | [Codex quick-start](CODEX.md) |
| A feature with several dependent tasks | [Feature index](SPEC.md) and [bundle format](docs/specs/README.md) |
| Changing user interface behavior | [Visual and interaction design](DESIGN.md) |
| Framing a decision or writing a focused request | [Request examples](docs/delivery/reusable-requests.md) |
| Coordinating several contributors | [Writer and reviewer handoff](docs/delivery/development-team.md) |
| Using shortcut phrases or numbered chat titles | [Shortcuts](SHORTCUTS.md) or [chat naming](CHAT_NAMING.md) |
| Reviewing the size or risk of a change | [Coding guardrails](karpathy-guidelines/SKILL.md) |
| Proactive reviews | [Documented recipes](docs/automation.md) |

The [local-reopen walkthrough](examples/qia-local-reopen.md) and its [spec bundle](docs/specs/qia-local-reopen-example/requirements.md) use a hypothetical QIA bug to show how to write a task and record evidence.

## Run the local shell

Use Node.js 24.22.0 with Corepack. The root manifest pins pnpm.

```sh
corepack pnpm install --frozen-lockfile
corepack pnpm dev
```

Open the local URL Vite prints. The page displays “Quality Intelligence Assistant.”

Run `corepack pnpm typecheck`, `corepack pnpm test`, and `corepack pnpm build` for the same application checks configured in [GitHub Actions](.github/workflows/ci.yml).

## Check the documentation

From the repository root:

```sh
python3 scripts/validate_template.py
python3 -m unittest discover -s tests -v
git diff --check
```

These commands check documents, links, and spec-bundle rules.

## License

[MIT](LICENSE). Copyright (c) 2026 Dan Tong. Dependency licenses are tracked in the [open-source hygiene notes](docs/open-source-hygiene.md#dependency-licenses).
