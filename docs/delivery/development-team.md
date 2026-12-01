# Development ownership and review

Use this guide when more than one contributor shares a task. When the implementer reviews their own work, label it as self-review. Do not claim independent verification unless another authorized reviewer performed it.

## Roles

| Role | Responsibility | Hypothetical QIA example |
| --- | --- | --- |
| Lead | Scope, task contract, assignments, integration, and evidence | Define which drawing data must survive offline reopen |
| Implementation writer | Smallest implementation within the owning boundary | Change the local project store and its direct caller |
| QA reviewer | Independently assess acceptance and failure paths when assigned | Check offline relaunch, failed save, and retry with two balloons |
| Security/domain reviewer | Review affected trust boundaries when required | Check that reopening stays local and preserves measurements and status |
| Human owner | Resolve product decisions and approve protected actions | Accept the local-reopen outcome after reviewing the evidence |

## One writer at a time

The current writer owns edits to shared artifacts. Reviewers inspect and run safe relevant checks without changing tracked files. Before transferring ownership, record the outgoing writer, affected paths, diff/branch/commit, check results, open findings, and incoming writer.

The coordinator alone updates PROJECT_STATE.md and the shared feature activity/task evidence after reconciling reports. On resume/compaction, reload the active pointer and recent activity, then verify actual files/candidates/results. Follow [feature specifications](../specs/README.md); a subagent report is REPORTED until checked.

Authorized isolated worktrees can separate implementation work. Follow the [branch ownership rule](../../WORKFLOW.md#branch-ownership) when setting them up, and keep one writer during integration. /Team alone creates a coordination plan. It does not authorize subagent spawning, new chats, messages, or assignments in external systems.

## Review and release

Reviewers use acceptance criteria derived from the task, not tests that merely repeat implementation. Report PASS, FAIL, or PENDING with evidence. The lead checks unresolved findings and integrates only within the owner's authorization.

Human review remains mandatory for sensitive data, entitlements, payments, notifications, hardware, migrations, or AI decisions that affect users. Preserve configured producer/verifier/protected-execution boundaries, physical human ACCEPT, consume-before-sign, replay/policy gates, and disabled approval controls when present. A document update, shortcut, or successful software test never bypasses them.

Follow [WORKFLOW.md](../../WORKFLOW.md) for issue/PR states and [PROJECT_STATE.md](../../PROJECT_STATE.md) for evidence and handoff fields.
