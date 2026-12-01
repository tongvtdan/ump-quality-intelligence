# Coding workflow

Start with the authorized request. A local change can go from a request to a reviewed diff. If using GitHub, link the issue and PR. If using a tracker, choose one authority for task status.

| Project setting | Value |
| --- | --- |
| Tracking | GitHub repository `tongvtdan/ump-quality-intelligence` with [GitHub Project #17](https://github.com/users/tongvtdan/projects/17). The project's Status field and options have not been read yet, so they are unconfirmed. Until Dan confirms, work from local requests and do not create issues or change board state. |
| Base branch | `main` for new work. Do not push or open a PR without Dan's confirmation. |
| Required checks and reviewers | Run **Validate template** and the application CI commands for workspace changes. The first hosted application run is pending. A change to inspection math or exports needs a second reviewer. No branch protection has been verified. |

## Branch ownership

Dan creates branches for this checkout. Agents only recommend a name and base, for example `fix/<issue>-restore-saved-balloons` from `main`. This applies to local, remote, and temporary branches, including branches created implicitly by a worktree or checkout command.

Use the current checkout when the work is authorized there. If the task needs a separate branch, recommend it and wait for Dan to provide it before making changes that depend on it.

## Choose the starting point

| What you have | What to do first | Where to record it |
| --- | --- | --- |
| An unresolved product idea | Identify the user, current workaround, evidence and smallest decision. Ask the owner to settle consequential tradeoffs. | A short proposal in the request. [Optional research prompts](docs/delivery/reusable-requests.md) |
| An agreed change | Write the intended result, scope, normal case and a realistic failure case. | Request or issue |
| A reported bug | Reproduce against a named candidate and trace where expected and observed behavior diverge. | Request or bug report |
| Several dependent changes | Link accepted behavior, technical design, tasks and activity. Start with a dependency-ready task. | [Feature bundle](docs/specs/README.md) |

## Make and verify the change

1. Inspect the working tree, owning code, applicable instructions and commands. Keep one writer per shared artifact. Preserve unrelated edits and follow the [branch ownership rule](#branch-ownership).
2. Implement one verifiable change. Use the closest meaningful test plus a check that exercises the affected boundary end to end. State which components were real and which were simulated.
3. Record the candidate, working directory, command, exit status, and expected versus observed result. A command that exits nonzero fails even if its summary lists passing tests. Give each acceptance criterion a verdict of PASS, FAIL or PENDING. A missing manual, hardware or external check stays PENDING.
4. If a check passes while the reported symptom persists, collect an observation that distinguishes possible causes. For a balloon that moves on reopen, compare the saved normalized coordinates with the restored coordinates and their rendered position.
5. Return the diff, acceptance evidence, unresolved findings and any decision needed. An unavailable required review stays PENDING. Describe who actually reviewed the change. Follow the [end-of-turn summary and next prompt](AGENTS.md#end-of-turn-summary-and-next-prompt) instructions and use the [handoff record](PROJECT_STATE.md) when work continues in another session.

These boundary and exit-status checks draw on the reported [AFK Pilot case study](https://github.com/phuryn/product-engineering/blob/65444f5140579916b965b8ee157e28728340a518/CASE-STUDIES.md#afk-pilot).

## GitHub, CI and release

When authorized, open a draft PR, link the actual issue, and move it to the configured review state when ready. Close the issue after acceptance and merge or explicit acceptance under project policy. Preserve branch protection, CI and human-review requirements. Require all configured checks to pass and at least one approval unless the owner explicitly allows solo merge. Mandatory human reviews still apply. Changes involving sensitive data, payments, entitlements, notifications, migrations, hardware or user-affecting AI decisions require human review. Keep existing protected-execution controls intact.

The [application workflow](.github/workflows/ci.yml) uses the pinned Node and pnpm versions for frozen installation, type-checking, tests, and a build. Verify the hosted `lint-test-build` job before requiring it. The [documentation workflow](.github/workflows/validate-template.yml) runs independently.

For a release involving multiple components, keep one ordered checklist for the candidate. For each component record its dependency, command or manual step, expected result, observed result, and evidence. Stop at a failed required step. Release assessment reports readiness. Publishing requires release authority.

[Proactive recipes](docs/automation.md) are documentation only.
