# Requests for coding work

Give the agent an outcome, relevant files or symptom, scope, and a way to recognize success. Plain language works in each client. The [shortcut catalogue](../../SHORTCUTS.md) is optional.

| Situation | Hypothetical QIA request |
| --- | --- |
| Investigate a bug | “A balloon moves after reopening a saved drawing. Reproduce with a synthetic PDF and two balloons. Compare the stored coordinates, restored coordinates, and rendered positions.” |
| Implement an agreed fix | “Fix the confirmed save/load mismatch and its direct callers. Preserve the last saved drawing and measurements on failure. Check offline reopen and retry.” |
| Verify or hand off | “Report whether the offline relaunch restored both balloons and their measurements. Include the checked candidate, which storage boundary was exercised, and the next pending check.” |

## When the product decision is still open

Use one short brief covering who has the problem, what they do today, the available evidence, and the decision the owner needs to make. Before proposing shared QIA projects, find out how quality engineers hand off a drawing and its measurements today. For a reported local-reopen bug, start with the reproducible save and reopen steps.

The upstream PM pack offers these optional methods. They can inform a brief without installing a plugin.

| Question | Upstream skills |
| --- | --- |
| What stage are we at, and what decision is next? | `start-here`, `propose` |
| Which users experience the problem, and who should we serve first? | `market-segments`, `beachhead-segment` |
| What alternatives exist, and where should we outperform them? | `competitor-analysis`, `value-curve` |
| Why would someone switch, and what could bring the next user? | `value-proposition`, `growth-loops` |

[Product Engineering PM skills](https://github.com/phuryn/product-engineering/tree/65444f5140579916b965b8ee157e28728340a518/product)
