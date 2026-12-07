# Privacy & Safety Model

## Hard Guarantees

1. **Explicit Granular Consent Gate**: Users explicitly toggle Camera, Microphone, and Cloud AI Frame Analysis before any stream or upload occurs (`src/features/privacy/consent-gate.tsx`).
2. **Offline / AI-Off Mode**: Toggling off `Send Downscaled Frame to Gemini AI` runs 100% locally via MediaPipe + deterministic CV math with zero network calls.
3. **Client-Side EXIF & GPS Stripping**: `stripExifAndDownscale()` (`src/lib/vision/exif-stripper.ts`) re-encodes uploads through an HTML5 `<canvas>` (`<= 1024px`, JPEG 0.85), stripping GPS coordinates, timestamps, and camera serial metadata before leaving the browser.
4. **Stateless Server Proxy**: API routes (`/api/coach`, `/api/realtime`, `/api/before-after`) process requests strictly in RAM, attach `Cache-Control: no-store`, write zero disk/DB records, and log zero image data.
5. **Local-Only Persistence & Delete Everything**: User preferences and Style DNA live exclusively in browser IndexedDB (`src/lib/storage/indexeddb.ts`). Clicking **Delete Everything** wipes IndexedDB, `localStorage`, and `sessionStorage`.
6. **Zero Appearance Judgment**: System prompts, Zod schemas, input inspection (`inspectUserNoteSafety`), and post-response safety filtering (`auditCoachingResponse`) block and regenerate any response evaluating attractiveness, body, skin, weight, age, or race.
7. **Security Hardening**: Strict CSP headers (`next.config.ts`), MIME/size caps, per-IP sliding-window rate limiting (`src/lib/safety/rate-limiter.ts`), and server-only `GEMINI_API_KEY`.
