# Guardrail examples for QIA

These examples use the [hypothetical QIA local-reopen scenario](../../examples/qia-local-reopen.md).

## Hidden assumptions

Weak approach: change how drawings reopen without checking a drawing with zero characteristics or an interrupted save.

Better approach: trace how the workspace saves and restores a drawing. Define what the inspector sees after a failed write and mark unchecked cases PENDING.

## Unnecessary abstraction

Weak approach: add a plugin registry for future storage adapters to fix one local snapshot.

Better approach: work within the local project store and its direct caller. Add an abstraction only when actual callers need it.

## Unrelated refactoring

Weak approach: fix a balloon that moves on reopen while renaming unrelated components.

Better approach: trace the saved and decoded coordinates to their rendered position. Fix the first boundary that introduces the mismatch and verify an offline relaunch.

## Verifiable goals

Weak approach: "make saving more reliable."

Better approach: “Two balloons and their measurements survive an offline relaunch. A failed save preserves the previous snapshot and offers Retry.” Record the result for each check before claiming PASS.

## Architectural boundaries

Weak approach: add mandatory cloud login because local save failed.

Better approach: keep the offline workflow and investigate the owning persistence path. A new sync/auth boundary needs its own scoped decision and authority.

## Conservative status

Weak approach: show "Saved" immediately even if persistence has failed.

Better approach: distinguish saving, saved, and failed-save states, preserve edits, and let the user retry. Unknown success remains unknown.

## Instruction drift

Weak approach: duplicate all shortcut/naming rules in CODEX.md and CLAUDE.md and later update only one.

Better approach: keep shared rules in AGENTS.md. Import it from the Claude Code and Gemini CLI entry points and link to it from the Codex quick-start. Read current files before concluding that an older adapter describes the actual architecture.

## Evidence honesty

Weak approach: copy a placeholder browser test command and report a successful relaunch.

Better approach: run the configured checks and record their output. Keep the browser relaunch PENDING until it is observed against the candidate.
