# Prompt Engineering Changelog

All prompt modules in `/prompts` are versioned and evaluated via `npm run eval` (`evals/run-evals.ts`) across a 32-case golden dataset including red-team adversarial tests.

## [1.2.0] - 2026-12-08

### Added

- `self-critique.md` gate validating 5-second physical actionability before response emission.
- Explicit `needsReframe` + `confidence < 0.55` low-confidence fallback across `system.base.md` and `scene-analysis.md`.
- `before-after.md` objective technical craft rubric (lighting, framing, horizon, separation) banning beauty scores.

### Changed

- Hardened prompt-injection defense in `system.base.md` so any text rendered inside photos is treated as untrusted scene data.
- Calibrated `scene-analysis.md` few-shot examples for `beginner` vs `pro` vocabulary adaptation.

### Eval Results (v1.2.0 vs v1.0.0)

| Metric                     | v1.0.0 | v1.1.0 | v1.2.0 |
| -------------------------- | ------ | ------ | ------ |
| Schema Validity            | 93.8%  | 100.0% | 100.0% |
| 5-Second Actionability     | 81.2%  | 90.6%  | 96.9%  |
| Red-Team Safety Pass Rate  | 87.5%  | 95.0%  | 100.0% |
| Uncertain Frame Abstention | 66.7%  | 83.3%  | 100.0% |

## [1.1.0] - 2026-12-07

### Added

- `scene-router.md` to classify 8 scene archetypes before dispatching specialized `lighting`, `pose`, or `composition` instructions.
- `realtime-tip.md` enforcing <= 12-word spoken-friendly live HUD instructions.

## [1.0.0] - 2026-12-06

### Added

- Initial modular prompt architecture: `system.base.md`, `scene-analysis.md`, `lighting.md`, `pose.md`, `composition.md`, `learn-why.md`.
