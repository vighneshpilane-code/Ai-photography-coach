# ADR 002: Why On-Device MediaPipe + Client Signal Math

## Status

Accepted

## Context

Sending every 60fps camera frame to a cloud LLM would violate privacy, cause massive bandwidth/API cost, and introduce unacceptable HUD lag.

## Decision

Run `@mediapipe/tasks-vision` (Pose Landmarker + Face Detector) and pure TypeScript Rec. 709 histogram/backlight/thirds math directly in the browser, rendering overlays on a `requestAnimationFrame` `<canvas>` with zero React re-renders per frame.

## Consequences

- **Positive**: 60fps viewfinder overlays, zero raw video frames leave the device for HUD guides, and full offline functionality when cloud AI is toggled off.
- **Negative**: Initial WASM/model download (~few MB from CDN) when MediaPipe loads lazily.
- **Mitigation**: Lazy initialization + `heuristic` fallback so the HUD continues smoothly even offline or behind strict firewalls.
