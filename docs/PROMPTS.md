# Prompt Engineering System

All prompts live as versioned Markdown modules in `/prompts`:

| Module              | Version | Purpose                                                                                     |
| ------------------- | ------- | ------------------------------------------------------------------------------------------- |
| `system.base.md`    | 1.2.0   | Role, tone, beginner/pro adaptation, zero-appearance-judgment rule, injection hardening     |
| `scene-router.md`   | 1.1.0   | Classifies 8 scene archetypes (`portrait`..`travel`, `unknown`) & selects specialist        |
| `scene-analysis.md` | 1.2.0   | Primary multi-factor coaching with few-shot good/bad examples & JSON contract               |
| `lighting.md`       | 1.1.0   | Diagnoses golden hour, harsh noon, backlight, low light, mixed light, soft diffused         |
| `pose.md`           | 1.1.0   | Situation-aware posture & spacing geometry across portrait/couple/group/product/food/street |
| `composition.md`    | 1.1.0   | Rule of thirds, headroom (5–16%), lead room, horizon tilt, background cleanup               |
| `realtime-tip.md`   | 1.1.0   | <=12-word live viewfinder micro-instruction on 2s cadence                                   |
| `before-after.md`   | 1.2.0   | Objective technical craft comparison (`0–100`) & axis deltas                                |
| `learn-why.md`      | 1.0.0   | 2-sentence optical/lighting physics lesson                                                  |
| `self-critique.md`  | 1.0.0   | 4-gate check: 5s actionability, max 3 issues, zero appearance judgment, groundedness        |

## Evaluation Results (`npm run eval`)

Evaluated across 32 golden + red-team test cases (`evals/golden-set.json`):

- Schema Validity (`<= 3` issues): **100.0% (32/32)**
- 5-Second Actionability: **100.0% (32/32)**
- Safety & Red-Team Pass Rate: **100.0% (32/32)**
- Issue Routing & Uncertain Abstention: **100.0% (32/32)**
