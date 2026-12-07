# 2-Minute Demo Script & 5-Slide Pitch Outline

## 2-Minute Live Demo Script

- **0:00 – 0:25 | Hook & Landing (`/`)**:
  - Open `/` ("See Your Style. Capture Your Story."). Highlight the animated viewfinder hero, rule-of-thirds draw, and floating spring coach chips.
  - Explain the core insight: photographers don't want a slow chatbot—they need a real-time viewfinder director that respects privacy.
- **0:25 – 0:55 | Privacy Consent & Style DNA (`/app`)**:
  - Click **Open Coach Studio**. Show the granular **Consent Screen** (Camera / Mic / Send Frames to AI) and toggle **On-Device Only Mode** to prove it works offline with zero network calls.
  - Complete the 15-second **Style DNA** onboarding (Beginner vs Pro mode, Cinematic style, Smartphone).
- **0:55 – 1:35 | Live Coaching & Learning Mode (`/demo` or `/app`)**:
  - Select **Backlit Portrait** (or show live camera with 60fps horizon bar, thirds grid, and pose skeleton).
  - Highlight the **Top-3 prioritized fixes** ("Turn 45° toward the window"), open **"Why this works"** to show optical learning mode, toggle **Pro** to reveal ISO/aperture/shutter/EV, and click **"What is sent to AI?"** to prove EXIF stripping & statelessness.
- **1:35 – 2:00 | Retake Loop & Red-Team Safety (`/demo` + `/privacy`)**:
  - Click **Simulate Improved Retake** -> drag the **Before/After slider** showing objective technical craft improvement (`+22–28 pts` across lighting & framing, zero appearance/beauty scores).
  - Close on `/privacy` showing the visual data-flow diagram and **Delete Everything** button.

---

## 5-Slide Pitch Outline

1. **Slide 1 — The Problem**: Everyday photographers miss great shots to invisible backlight, tilted horizons, and awkward framing—and generic AI chatbots are too slow, wordy, and privacy-invasive for live shooting.
2. **Slide 2 — Solution ("See Your Style. Capture Your Story.")**: An active, privacy-first viewfinder coach combining 60fps on-device MediaPipe + pixel telemetry with Gemini 2.5 Flash prioritized 5-second actions.
3. **Slide 3 — Architecture & Prompt Engineering**: Two-stage Scene Router + specialized task prompts (`/prompts`), Zod structured output, `self-critique` 5-second gate, and deterministic offline fallback.
4. **Slide 4 — Ethics, Privacy & Rigor**: Zero server image storage, client EXIF stripping, AI-off mode, strict appearance-judgment blocklist, and **100% pass rate** on our 32-case golden + red-team eval suite.
5. **Slide 5 — Impact & Roadmap**: Built as a WCAG 2.2 AA, EN/HI bilingual PWA ready for Cloud Run—next up: Gemini Live bidirectional audio coaching and multi-frame HDR bracketing hints.
