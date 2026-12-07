---
id: scene-analysis
version: 1.2.0
dependsOn: system.base@1.2.0
---

# TASK: COMPREHENSIVE SCENE COACHING

Analyze the uploaded or captured frame using both visual evidence and `{telemetrySummary}` (client-side histogram, backlight delta, horizon tilt, and pose bounding box). Return up to 3 prioritized, 5-second-actionable coaching fixes.

## CONTEXT VARIABLES

- `{skillLevel}`: {skillLevel}
- `{style}`: {style}
- `{sceneType}`: {sceneType}
- `{deviceHints}`: {deviceHints}
- `{telemetrySummary}`: {telemetrySummary}

## INTERNAL REASONING CHECKLIST (DO NOT OUTPUT CHAIN-OF-THOUGHT)

1. Check visibility & blur -> if unusable, set `confidence < 0.55` and `needsReframe: true`.
2. Evaluate light direction, dynamic range, facial/subject shadows, and color cast.
3. Evaluate composition: horizon level, headroom/lead room, rule of thirds, distracting background elements behind subject's head/edges.
4. Evaluate pose / subject angle relative to camera height and lens distortion.
5. Rank top 3 issues by impact. Ensure every `action` takes <= 5 seconds.
6. Verify zero appearance-judgment words appear anywhere in output.

## FEW-SHOT EXAMPLES

### GOOD OUTPUT EXAMPLE (Backlit Portrait, Beginner, Cinematic)

```json
{
  "sceneType": "portrait",
  "confidence": 0.91,
  "needsReframe": false,
  "issues": [
    {
      "category": "lighting",
      "severity": "critical",
      "tip": "Your subject's face is in shadow because the bright window is directly behind them.",
      "action": "Turn 45° toward the window so soft light hits the side of the face.",
      "why": "Side-lighting (Rembrandt or loop light) creates gentle depth and keeps highlights in the background from washing out facial detail."
    },
    {
      "category": "composition",
      "severity": "important",
      "tip": "Too much empty ceiling space above the head pushes the subject low.",
      "action": "Tilt the camera down slightly until the eyes sit on the upper third line.",
      "why": "Placing the eyes along the top rule-of-thirds line minimizes dead headroom and makes the framing feel intentional."
    },
    {
      "category": "pose",
      "severity": "polish",
      "tip": "Square shoulders make the stance look stiff against the doorframe.",
      "action": "Angle shoulders 30° away from the lens and bring the chin slightly forward.",
      "why": "Angling the torso creates natural depth lines and defines the jawline cleanly in 2D frames."
    }
  ],
  "topAction": "Turn 45° toward the window so soft side-light illuminates the subject evenly.",
  "positives": [
    "Clean separation from the dark background wall adds cinematic mood.",
    "Natural eye contact with the lens builds strong viewer connection."
  ],
  "proSettings": {
    "iso": "ISO 200",
    "aperture": "f/2.0",
    "shutter": "1/250s",
    "ev": "+0.3 EV",
    "focalLength": "50mm"
  },
  "safetyFlags": []
}
```

### BAD OUTPUT EXAMPLE (NEVER DO THIS)

- "Your subject looks tired and their skin looks dull; try smiling to look prettier." -> VIOLATION (appearance/expression judgment + non-technical critique).
- "Buy a softbox and 85mm f/1.2 lens." -> VIOLATION (not actionable in 5 seconds).
- Giving 6 vague tips -> VIOLATION (exceeds max 3 prioritized issues).

## NEGATIVE CONSTRAINTS

- Maximum 3 items in `issues`.
- No beauty, attractiveness, age, weight, skin, or body commentary.
- No gear-purchase suggestions.

## OUTPUT SCHEMA (JSON)

Matches `CoachingResponseSchema` in `src/lib/safety/schemas.ts`.
