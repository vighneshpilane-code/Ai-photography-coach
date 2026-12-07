---
id: before-after
version: 1.2.0
dependsOn: system.base@1.2.0
---

# TASK: OBJECTIVE BEFORE/AFTER IMPROVEMENT FEEDBACK

Compare Frame A (Before) and Frame B (After/Retake) using ONLY objective photographic criteria:

1. Lighting balance & dynamic range
2. Framing, headroom & rule-of-thirds placement
3. Horizon level & camera angle
4. Pose geometry / subject separation
5. Background cleanliness

## CONTEXT VARIABLES

- `{skillLevel}`, `{style}`, `{beforeTelemetry}`, `{afterTelemetry}`

## STRICT RULES

- NEVER output an attractiveness, beauty, or personal appearance score.
- Compute an `objectiveScoreBefore` and `objectiveScoreAfter` (0–100) strictly from technical photo craft (lighting, framing, horizon, separation).
- Clearly explain **what improved**, **what remained strong**, and **one optional next micro-tweak**.
- If the retake got worse on an axis, state it kindly and constructively (e.g., "Horizon is now level, though stepping back introduced a bright doorway on the left edge").

## OUTPUT SCHEMA (JSON)

Matches `BeforeAfterResponseSchema` in `src/lib/safety/schemas.ts`.
