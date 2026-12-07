# ADR 001: Why Gemini (`gemini-2.5-flash` via `@google/genai`)

## Status

Accepted

## Context

The AI Personal Photography Coach must inspect a frame alongside telemetry and return structured, multi-axis coaching (lighting, pose, composition, angle, and educational "Why?" explanations) within live shooting latency.

## Decision

Use Google's `@google/genai` SDK targeting `gemini-2.5-flash` (configurable via `GEMINI_MODEL`), paired with strict `responseSchema` JSON enforcement and Zod validation.

## Consequences

- **Positive**: Multimodal image + telemetry reasoning in a single low-latency call; native `responseSchema` eliminates brittle regex parsing; configurable via `GEMINI_MODEL`.
- **Negative**: Requires server-side API proxy and graceful deterministic on-device fallback when offline or unconfigured.
- **Mitigation**: `PhotographyCoachService` wraps `GeminiGeneratorPort` for dependency injection, testing, and instant fallback to `buildOnDeviceCoaching()`.
