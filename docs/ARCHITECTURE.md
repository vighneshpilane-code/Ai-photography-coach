# Architecture Overview

## Hybrid Edge + Cloud Design

`AI Personal Photography Coach` separates **zero-latency spatial/luminance telemetry** (browser) from **semantic photographic coaching** (stateless Gemini proxy):

```mermaid
flowchart LR
  Cam["Camera Stream / Upload"] --> EdgeCV["Browser Edge CV\n(MediaPipe Pose/Face + Histogram + Gyro)"]
  EdgeCV --> HUD["60fps rAF Canvas HUD\n(Thirds, Horizon, Headroom, Pose)"]
  Cam --> Scrub["Client EXIF/GPS Stripper\n(<=1024px JPEG)"]
  Scrub --> Consent{"Send Frames to AI?"}
  Consent -- "OFF (Private/Offline)" --> LocalCoach["Deterministic On-Device Coach"]
  Consent -- "ON (HTTPS)" --> Proxy["Stateless Next.js API\n(/api/coach, /api/realtime, /api/before-after)"]
  Proxy --> Guard["Zod + Injection Guard + Rate Limit"]
  Guard --> Router["Stage 1: Scene Router Prompt"]
  Router --> Spec["Stage 2: Specialized Task Prompt"]
  Spec --> Gemini["Gemini 2.5 Flash\n(responseSchema JSON)"]
  Gemini --> Safety["Post-Response Appearance Safety Filter"]
  Safety --> UI["Coaching Cards + Why? + Voice + Before/After"]
  LocalCoach --> UI
```

## Directory Structure

- `src/app/` — Next.js 15 App Router pages (`/`, `/app`, `/demo`, `/privacy`, `/about`) & stateless API routes (`/api/*`)
- `src/features/` — Vertical domain slices (`capture`, `coach`, `privacy`, `profile`)
- `src/lib/vision/` — Pure Rec. 709 histogram/backlight/thirds math, EXIF scrubber, MediaPipe client
- `src/lib/gemini/` — Dependency-injected `PhotographyCoachService` & `SdkGeminiPort`
- `src/lib/prompts/` — Versioned `/prompts/*.md` loader & context variable interpolator
- `src/lib/safety/` — Shared Zod schemas, appearance-judgment/injection filter, sliding-window rate limiter
- `src/lib/motion/` — GPU-friendly Framer Motion tokens (`DURATIONS`, `EASINGS`, `SPRINGS`, `VARIANTS`)
- `src/lib/storage/` — Local-only IndexedDB persistence + one-click `deleteAllLocalData()`
- `prompts/` — Versioned Markdown prompt modules + `CHANGELOG.md`
- `evals/` — 32-case golden + red-team evaluation harness
- `docs/adr/` — Architecture Decision Records (`001`–`003`)
