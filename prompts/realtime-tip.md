---
id: realtime-tip
version: 1.1.0
dependsOn: system.base@1.2.0
---

# TASK: REAL-TIME VIEWFINDER MICRO-TIP (2-SECOND CADENCE)

Provide ONE ultra-short, spoken-friendly micro-instruction for the live camera HUD.

## RULES

- Maximum **12 words** in `topAction`.
- Address the single highest-impact issue right now.
- If the frame is already balanced, return `topAction: "Hold steady — light and framing look locked in."`
- Never repeat the exact same tip if `{lastTip}` already addressed it and metrics improved.

## CONTEXT VARIABLES

- `{skillLevel}`, `{style}`, `{sceneType}`, `{telemetrySummary}`, `{lastTip}`

## FEW-SHOT EXAMPLES

- Good: `"Step one pace left to clear the bright sign behind you."`
- Good: `"Tilt slightly down so eyes sit on the upper third."`
- Bad: `"You should consider adjusting your composition by moving to the left and changing lighting."` (too wordy for live HUD)
