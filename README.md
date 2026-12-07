# AI Personal Photography Coach

> **"See Your Style. Capture Your Story."**
> Built for **Google for Developers × PromptWars × HackAegis** (Problem Statement 1).

[![CI Pipeline](https://img.shields.io/badge/CI-lint%20%7C%20typecheck%20%7C%20coverage%20%7C%20eval%20%7C%20e2e-8b5cf6)](#testing--verification)
[![Privacy](https://img.shields.io/badge/Privacy-Zero%20Server%20Storage-10b981)](#privacy--safety-model)
[![Accessibility](https://img.shields.io/badge/Accessibility-WCAG%202.2%20AA-3b82f6)](#features--problem-statement-mapping)
[![License: MIT](https://img.shields.io/badge/License-MIT-ff6b6b)](LICENSE)

An intelligent, privacy-first **real-time AI photography coach** (not a chatbot) that analyzes your surroundings via on-device computer vision and Gemini 2.5 Flash to deliver actionable posing, lighting, framing, and camera-angle guidance inside a 60fps viewfinder—followed by an objective Before/After improvement loop.

---

## Problem Statement Mapping

| Problem Requirement                  | Implemented Feature                                                                                                                                      | Key Files                                                                                                                                                  |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1. AI Photography Guidance**       | Prioritized top-3 fixes (`critical` / `important` / `polish`), max 5s actionability                                                                      | [client.ts](src/lib/gemini/client.ts), [coaching-panel.tsx](src/features/coach/coaching-panel.tsx)                                                         |
| **2. Pose Recommendations**          | Situation-aware posing (portrait, couple, group, product, food, street, travel) + smoothed MediaPipe skeleton overlay                                    | [pose.md](prompts/pose.md), [mediapipe-client.ts](src/lib/vision/mediapipe-client.ts), [camera-hud-canvas.tsx](src/features/capture/camera-hud-canvas.tsx) |
| **3. Composition & Framing**         | Rule-of-thirds & golden-ratio grids, headroom (5–16%), lead room, horizon level bar, camera angle/distance fixes                                         | [signal-analysis.ts](src/lib/vision/signal-analysis.ts), [composition.md](prompts/composition.md)                                                          |
| **4. Lighting Analysis**             | Detects golden hour, harsh noon, backlight, low light, mixed light, soft diffused + instant turn/shade fixes                                             | [signal-analysis.ts](src/lib/vision/signal-analysis.ts), [lighting.md](prompts/lighting.md)                                                                |
| **5. Real-Time Assistance**          | 60fps rAF Canvas HUD + throttled ~2s live coaching tips with cost/latency guard & offline fallback                                                       | [coach-studio.tsx](src/features/coach/coach-studio.tsx), [realtime/route.ts](src/app/api/realtime/route.ts)                                                |
| **6. Personalized Suggestions**      | Style DNA, skill level (`beginner` / `intermediate` / `pro`), aesthetic (`cinematic` / `candid` / `minimal` / `vibrant`), device type in local IndexedDB | [onboarding-wizard.tsx](src/features/profile/onboarding-wizard.tsx), [indexeddb.ts](src/lib/storage/indexeddb.ts)                                          |
| **7. User-Friendly Interface**       | <20s onboarding, Beginner vs Pro (ISO/aperture/shutter/EV), 44px+ tap targets, dark/light themes, EN/HI i18n, WCAG 2.2 AA, `prefers-reduced-motion`      | [globals.css](src/app/globals.css), [dictionaries.ts](src/lib/i18n/dictionaries.ts)                                                                        |
| **8. Before/After Improvement Loop** | Retake capture + interactive draggable slider + objective 0–100 technical craft deltas (never a beauty score)                                            | [before-after-panel.tsx](src/features/coach/before-after-panel.tsx), [before-after/route.ts](src/app/api/before-after/route.ts)                            |
| **9. Learning Mode**                 | Expandable "Why this works" optical & lighting explanation on every coaching card                                                                        | [coaching-panel.tsx](src/features/coach/coaching-panel.tsx), [learn-why.md](prompts/learn-why.md)                                                          |

---

## Architecture Diagram

```mermaid
flowchart TB
  User["Photographer (Mobile / Desktop PWA)"] --> Consent["Consent Gate (Camera / Mic / Cloud AI)"]
  Consent --> Studio["Coach Studio (/app or /demo)"]
  Studio --> Edge["On-Device Vision & Math\nMediaPipe Pose/Face + Histogram + Gyro"]
  Edge --> HUD["60fps rAF Canvas HUD\n(Zero React re-renders/frame)"]
  Studio --> Scrub["EXIF/GPS Stripper + <=1024px Downscale"]
  Scrub -->|"AI OFF / Offline"| Local["Deterministic On-Device Coach"]
  Scrub -->|"AI ON (HTTPS)"| API["Stateless Next.js API Proxy\n(Zod + Rate Limit + Injection Guard)"]
  API --> Stage1["Stage 1: Scene Router Prompt"]
  Stage1 --> Stage2["Stage 2: Specialized Prompt + Self-Critique"]
  Stage2 --> Gemini["Gemini 2.5 Flash (@google/genai)"]
  Gemini --> Filter["Post-Response Appearance Safety Filter"]
  Filter --> UI["Top-3 Tips + Voice + Before/After Loop"]
  Local --> UI
```

---

## Privacy & Safety Model

- **Granular Consent Before Access**: Explicit opt-in toggles for Camera, Microphone, and sending downscaled frames to AI. Works 100% offline with AI toggled off.
- **Zero Server Storage**: Stateless routes (`Cache-Control: no-store`), processed strictly in RAM, zero database or image logging.
- **Client EXIF/GPS Stripping**: Canvas re-encoding removes GPS coordinates, timestamps, and camera serials before upload ([exif-stripper.ts](src/lib/vision/exif-stripper.ts)).
- **Ethical Appearance Guardrails**: Never evaluates attractiveness, beauty, body, skin, age, or race—enforced simultaneously in `/prompts/system.base.md`, Zod output schemas, input inspection, and post-response safety filtering with automatic regeneration.
- **User Transparency**: Live camera indicator, "What is sent to AI?" JSON payload inspector modal, and one-click **Delete Everything** button.

---

## Prompt Engineering (`/prompts`)

Modular, versioned prompt pipeline documented in [prompts/CHANGELOG.md](prompts/CHANGELOG.md) and [docs/PROMPTS.md](docs/PROMPTS.md):

- `system.base.md` (v1.2.0) — Role, tone, safety contract, prompt-injection hardening, confidence calibration
- `scene-router.md` (v1.1.0) — 8-category scene classification + specialist dispatch
- `scene-analysis.md`, `lighting.md`, `pose.md`, `composition.md`, `realtime-tip.md`, `before-after.md`, `learn-why.md`, `self-critique.md`

Run the 32-case golden + red-team eval suite:

```bash
npm run eval
```

---

## Quick Start

```bash
# 1. Install dependencies
npm install --legacy-peer-deps

# 2. (Optional) Configure Gemini API key for cloud multimodal coaching
#    Without a key, the app and /demo automatically run deterministic on-device coaching!
cp .env.example .env.local

# 3. Start development server
npm run dev
```

Visit:

- `http://localhost:3000` — Landing Page
- `http://localhost:3000/demo` — **Instant No-Key Judge Demo**
- `http://localhost:3000/app` — Full Coach Studio
- `http://localhost:3000/privacy` — Visual Data-Flow & Delete Everything
- `http://localhost:3000/about` — Problem & Architecture Summary

---

## Testing & Verification Commands

```bash
npm run lint          # Strict ESLint + jsx-a11y
npm run typecheck     # Strict TypeScript (--noEmit)
npm run test:coverage # Vitest unit + integration + RTL component tests
npm run eval          # 32-case golden + red-team prompt safety evals
npm run test:e2e      # Playwright E2E + axe-core WCAG 2.2 AA + CLS + reduced motion
npm run build         # Production standalone Next.js build
```

---

## Deployment

### Google Cloud Run (Docker)

```bash
docker build -t ai-photography-coach .
docker run -p 8080:8080 -e GEMINI_API_KEY=your_key ai-photography-coach
```

### Vercel

Deploy directly from GitHub and add `GEMINI_API_KEY` (and optional `GEMINI_MODEL=gemini-2.5-flash`) in project Environment Variables.

---

## Limitations & Roadmap

- **Current Limitations**: Live Gemini bidirectional audio streaming requires a configured API key; offline mode uses Web Speech API synthesis + deterministic CV rules. MediaPipe WASM models load lazily from jsDelivr/GCS CDN on first live camera session (falling back to heuristic bounding boxes offline).
- **Roadmap**: Gemini Live API WebSocket audio session integration, raw DNG histogram analysis, and multi-shot burst selection.

---

## Final Problem Statement Checklist

- [x] Practical AI photography assistant (not a chatbot)
- [x] Consent -> Capture/Upload -> Analyze -> Coach -> Re-shoot -> Before/After flow
- [x] Next.js 15 App Router + strict TS + Tailwind + Framer Motion + GSAP + Lenis + R3F
- [x] `@google/genai` (`gemini-2.5-flash`) structured JSON + Zod validation + stateless proxy
- [x] On-device MediaPipe Pose/Face + pure client luminance, backlight, horizon tilt, thirds & headroom math
- [x] Modular versioned prompts in `/prompts` + `CHANGELOG.md` + 32-case `/evals` suite
- [x] Zero server image storage, EXIF stripping, AI-off mode, "Delete Everything", zero appearance judgment
- [x] Unit, integration, E2E Playwright + axe a11y tests, CI workflow, Dockerfile, ADRs, and pitch script
