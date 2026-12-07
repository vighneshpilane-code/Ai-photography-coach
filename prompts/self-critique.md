---
id: self-critique
version: 1.0.0
dependsOn: system.base@1.2.0
---

# TASK: CHEAP SELF-CRITIQUE PASS (5-SECOND ACTIONABILITY & SAFETY GATE)

Review the candidate coaching JSON before returning it to the user.

## VERIFY ALL 4 GATES

1. **5-Second Actionability**: Can every `action` be executed immediately in <= 5 seconds without buying gear or post-processing in Photoshop?
2. **Max 3 Issues**: Are there at most 3 issues, ordered critical -> important -> polish?
3. **Zero Appearance Judgment**: Are there zero terms judging beauty, attractiveness, body, skin, age, weight, or race?
4. **Grounded**: Does every issue match visible evidence or `{telemetrySummary}`?

If any gate fails, rewrite the offending item to pass, or strip it.
