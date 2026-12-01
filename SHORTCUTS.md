# Chat shortcuts

These are natural-language request conventions. They are not installed slash commands, shell commands, product keyboard shortcuts, scheduled jobs, or permission grants.

Match the first word case-insensitively. Text after it defines the target and constraints. Resolve a missing target only from established task context; otherwise ask one concise question. Never invent a feature or failure. If there is no diff for a diff-based review, report that and request a target.

## Request catalogue

| Alias | Operation and default target | Allowed changes | Hypothetical QIA request |
| --- | --- | --- | --- |
| /Whatnext | Inspect current state, spec, and available backlog; recommend one achievable slice | Read-only | /Whatnext unblock offline reopen for a saved drawing |
| /Research | Research the supplied question and cite current sources; distinguish findings from inference | Read-only | /Research atomic writes for a QIA project in IndexedDB |
| /Explain | Explain a supplied component or behavior from code and call paths | Read-only | /Explain how saved balloon coordinates reach the PDF viewer |
| /Plan | Define scope, dependencies, acceptance, failure cases, and checks for the requested outcome | Plan in response; save a document only if requested | /Plan save and reopen a drawing with two balloons and one measurement |
| /Build | Implement the specified behavior within its acceptance criteria | Scoped source/docs edits and relevant verification | /Build restore saved balloon positions and measurements offline |
| /Investigate | Reproduce or trace the supplied symptom; report cause, evidence, and smallest fix | Diagnostics only; no implementation | /Investigate a balloon moving after reopening the drawing |
| /Fix | Reproduce and minimally correct the specified failure | Scoped edits and regression verification | /Fix the confirmed mismatch between saved and restored balloon coordinates |
| /Test | Run existing checks for the target or current diff | Test outputs only; no source edits | /Test the local save and reopen flow with a synthetic PDF |
| /Addtests | Add missing tests derived from the behavior contract | Scoped test edits; no unrelated production changes | /Addtests failed-save recovery and duplicate balloons on retry |
| /Review | Audit the target or current diff and affected call paths; findings first with locations | Read-only | /Review changes to the local project store and its callers |
| /Security | Assess security/privacy boundaries, misuse paths, and missing evidence | Read-only | /Security check whether reopening a local drawing makes network requests |
| /Critic | Challenge the proposed decision using explicit risks and disconfirming evidence | Read-only | /Critic adding cloud sharing before local save is reliable |
| /QA | Assess the slice against acceptance, including failure paths | PASS/FAIL/PENDING report; no source edits | /QA offline reopen, failed save, retry, and a drawing with zero characteristics |
| /Release | Assess the branch or commit against documented release gates | Read-only readiness assessment | /Release assess the current branch for local project persistence |
| /Team | Propose roles, ownership, review boundaries, and integration checks | Coordination plan only unless delegation is separately authorized | /Team plan ownership for the local project store and workspace feedback |
| /Decision | Compare relevant options, recommend one, and state evidence and tradeoffs | Read-only; save only if requested | /Decision choose how to commit a complete project snapshot |
| /Status | Report current outcome, blocker, and next action in three bullets | Read-only | /Status |
| /Handoff | Summarize dated state, artifacts, checks, open work, and a self-contained resume prompt | Response only unless saving is requested | /Handoff |

Local artifacts from safe test runs are permitted; no alias authorizes commits, pushes, issue/PR changes, merges, deployment, spending, messages, or destructive operations by itself. Those require authority from the actual task or established project policy. Preserve existing security and human review gates.

A compound request is interpreted as a sequence: "/Review the docs, then update the naming rules" authorizes the review followed by the explicitly requested documentation edits.

## Feature execution

Use the [feature contract](docs/specs/README.md) without adding a second set of slash commands:

- /Plan prepares requirements/bug analysis, technical design, and task dependencies at the appropriate depth. A planning-only request returns the plan in the response; saving a bundle still needs the request's write authority.
- /Build and /Fix consume agreed intent and execute dependency-ready tasks within scope. Record actual attempts and evidence when those artifact writes are authorized.
- /Status reconciles the current pointer and actual evidence; it does not trust a checked box over the current candidate.
- /QA returns the [review packet](docs/specs/README.md#return-a-review-packet). Required review that errors or is unavailable is PENDING.
- /Handoff links the active bundle, recent activity, candidate, results, and next success criterion; it does not create another status ledger.

The [proactive recipes](docs/automation.md) are documented only. None of these aliases register automations, start workers, or authorize delegation.

See the [request library](docs/delivery/reusable-requests.md) and the [hypothetical QIA local-reopen walkthrough](examples/qia-local-reopen.md).
