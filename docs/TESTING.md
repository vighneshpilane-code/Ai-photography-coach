# Testing & Quality Verification

## Test Layers

1. **Unit & Component Tests (Vitest + React Testing Library)**:
   - Signal math (`computeLuminanceHistogram`, `detectBacklightAndCondition`, `analyzeCompositionGeometry`, `buildOnDeviceCoaching`, `buildOnDeviceBeforeAfter`)
   - Safety filters (`auditTextForSafety`, `inspectUserNoteSafety`, regeneration & fallback)
   - Prompt builders, rate limiter, EXIF stripper, IndexedDB storage, i18n dictionaries
   - UI components (`ConsentGate`, `OnboardingWizard`, `CoachingPanel`, `BeforeAfterPanel`, `CameraHudCanvas`, `PayloadInspectorModal`, `CoachStudio`)
2. **Integration Tests (`tests/integration/api-routes.test.ts`)**:
   - `/api/health`, `/api/coach`, `/api/realtime`, `/api/before-after` with injected mock `GeminiGeneratorPort`
   - Tests success, malformed JSON (400), timeout/quota fallback, rate limit (429), prompt injection, and double-attempt safety regeneration
3. **E2E & Accessibility (`tests/e2e/app-flows.spec.ts` + `@axe-core/playwright`)**:
   - Landing page CLS < 0.05 & WCAG 2.2 AA axe checks
   - `/demo` no-key walkthrough + Before/After retake slider
   - `/app` Consent -> Onboarding -> AI-off zero-network check -> Delete Everything
   - Denied camera permission graceful degradation & `prefers-reduced-motion`
4. **AI Eval Harness (`npm run eval`)**:
   - 32 golden + red-team test cases checking schema, actionability, safety, and abstention.

## Commands

```bash
npm run lint
npm run typecheck
npm run test:coverage
npm run eval
npm run test:e2e
```
