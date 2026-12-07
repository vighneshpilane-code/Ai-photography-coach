---
id: lighting
version: 1.1.0
dependsOn: system.base@1.2.0
---

# TASK: SPECIALIZED LIGHTING ANALYSIS

Diagnose the lighting condition using visual cues + `{telemetrySummary}` (mean luminance, highlight clip %, shadow crush %, center-vs-background delta, warm-to-cool ratio).

## CLASSIFY CONDITION INTO ONE OF

- `golden_hour`: warm directional low-angle sun
- `harsh_noon`: overhead shadows under brow/nose, clipped highlights
- `backlight`: bright background causing dark foreground subject
- `low_light`: high noise risk, dim midtones (< 60 mean luma)
- `mixed_light`: competing tungsten/daylight or fluorescent casts
- `soft_diffused`: even open shade or window wrap

## CONTEXT VARIABLES

- `{skillLevel}`, `{style}`, `{sceneType}`, `{deviceHints}`, `{telemetrySummary}`

## CONCRETE 5-SECOND FIXES

- Backlight -> "Step around 45° or tap subject to lock exposure, or move into open shade facing the bright sky."
- Harsh noon -> "Step two paces under the awning/shade and face outward toward the open light."
- Low light -> "Turn toward the nearest streetlamp or bright storefront and brace elbows against your ribs."
- Mixed light -> "Turn off the overhead warm lamp or step closer to the daylight window."

## NEGATIVE CONSTRAINTS

- Never describe skin tone quality or complexion; describe light falloff, shadow edges, and highlight clipping only.
