# Contributing to QIA (UMP Quality Intelligence Assistant)

Thank you for helping. The project is in its documentation phase, so the most useful contributions right now are review, domain knowledge, and synthetic test fixtures. Code contributions open up as the first milestone lands (see the [roadmap](SPEC.md#roadmap)).

By taking part you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md). Report security problems through [SECURITY.md](SECURITY.md), not public issues.

> QIA is released under the [MIT License](LICENSE). By contributing you agree your contribution is licensed under MIT. Do not submit code you cannot license that way. No CLA is required. A `Signed-off-by` line on commits (DCO) is welcome.

## What helps most today

- Quality engineers: check the [PRD](PRD.md) acceptance examples and the AS9102 handling against real practice. Say what is wrong or missing.
- Anyone: propose or create **synthetic** fixtures (drawings, workbooks, templates). Never share real customer drawings, real FAI templates, or real measurements.
- Developers: review the [architecture overview](docs/architecture/overview.md) and the [reuse map](docs/reference/reuse-map.md), and comment on the open decisions.

## Ground rules

1. **Trust first.** Anything touching inspection math, status, export, or balloon positioning needs tests that cover edge cases: bilateral, unilateral, `MAX`, `MIN`, empty samples, null nominal, note, visual, dual dimensions, angles.
2. **Conservative status.** Unknown or unparseable limits give `OPEN`, never `OK`.
3. **Local by default.** Do not add network calls to the default workflow.
4. **Small slices.** One verifiable change per pull request. Link the issue.
5. **Dependencies.** Record the license and bundle-size impact in the PR. Accepted licenses: MIT, ISC, BSD, Apache-2.0. Ask first for anything else.
6. **No private data.** No secrets, tokens, customer files, or internal organization references. See the [strip list](docs/open-source-hygiene.md#strip-list).

## Workflow

1. Open an issue describing the outcome, or comment on an existing one. For larger work, propose a [feature bundle](docs/specs/README.md).
2. Create your branch from `main` in your fork, then make the change. If you use an agent, it may suggest a name and base. Follow the [branch ownership rule](WORKFLOW.md#branch-ownership).
3. Run the checks listed in [AGENTS.md](AGENTS.md#commands). Today that is `python3 scripts/validate_template.py` and `python3 -m unittest discover -s tests -v`.
4. Open a pull request using the template. State the candidate tested, the commands you ran, and what you did not check.
5. A maintainer reviews. Changes to inspection math or exports need a second reviewer who has read the acceptance cases.

AI-assisted contributions are welcome under the same rules. You are responsible for what you submit, and AI review does not replace human review of inspection logic.

## Good first issues

Fixture generators, documentation fixes, translations of unit and tolerance examples, and test cases for parsing formats you see in real drawings (described, not copied).
