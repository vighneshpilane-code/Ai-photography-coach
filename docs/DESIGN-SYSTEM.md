# Design System, Motion & Image Guidelines

## 1. Visual Identity & Color Tokens (`src/app/globals.css`)
- **Dark Cinematic Base**: `#0A0A0F` canvas (`--bg-canvas`), `#11121A` elevated (`--bg-elevated`), translucent glass cards (`rgba(16, 17, 26, 0.72)` with `backdrop-blur: 18px` and `1px` gradient borders).
- **Light Theme**: `#F7F8FC` canvas, `#FFFFFF` elevated, dark slate ink (`#0F172A`) preserving WCAG 2.2 AA contrast.
- **Signature Accent Gradient**: Coral (`#FF7A6B`) → Violet (`#9B5CFF`) → Blue (`#4C8DFF`), paired with subtle aurora light-leak glows and 2–3% film-grain overlay.
- **Typography**: `Space Grotesk` headings (`.text-hero` & `.text-section` fluid `clamp()`) + `Plus Jakarta Sans` UI copy.
- **Layout & Touch**: 8pt spacing rhythm, `rounded-2xl` / `rounded-3xl` geometry, minimum `44px` tap targets, visible focus-visible outline, custom 404 (`src/app/not-found.tsx`).

## 2. Motion Tokens (`src/lib/motion/tokens.ts`)
- **Durations**: `instant` (`150ms`), `fast` (`220ms`), `normal` (`350ms`), `moderate` (`450ms`), `slow` (`600ms`).
- **Easings & Springs**: Cubic-bezier curves (`standard`, `entrance`, `exit`, `smooth`) + Framer Motion springs (`snappy`, `gentle`, `bouncy`).
- **GPU-Only Rule**: All UI animations animate `transform` and `opacity` exclusively.
- **Lazy-Loaded Heavy Motion**: GSAP + ScrollTrigger (`HowItWorksTimeline`), Lottie (`LottieShutterBadge`), and React Three Fiber (`Hero3DAperture`) load lazily and swap to static/fade fallbacks under `prefers-reduced-motion: reduce`.
- **60fps Canvas HUD**: `CameraHudCanvas` renders grids, horizon tilt, pose skeleton, and light arrows on `<canvas>` via `requestAnimationFrame` + refs with zero per-frame React re-renders.

## 3. Photo & Image Pipeline (`public/images/` + `next/image`)
- **Consistent Grade & Treatment**: Every sample and gallery photograph shares a 35mm shallow-DOF warm coral/violet grade, rounded corners, subtle shadow, dark legibility scrim, `CINEMATIC_BLUR_DATA_URL` placeholder, explicit `width`/`height`, and responsive `sizes`.
- **Format Delivery**: `next.config.ts` serves AVIF/WebP automatically (`formats: ['image/avif', 'image/webp']`).
- **Ethical Asset Policy**: All people shown in `/public/images/` are synthetic fictional subjects generated specifically for this hackathon—never real identifiable individuals.
- **Asset Manifest**:
  - `hero-rooftop.jpg` — Golden-hour rooftop portrait with right-side UI negative space
  - `couple-beach.jpg` — Sunset beach silhouette couple
  - `street-rain.jpg` — Night rainy neon reflections with umbrella
  - `food-brunch.jpg` — Window-lit overhead artisan brunch spread
  - `travel-mountain.jpg` — Sunrise mountain ridge leading lines
  - `product-studio.jpg` — Minimalist rangefinder camera on coral/violet backdrop
  - `before-backlight.jpg` & `after-balanced.jpg` — Cafe backlight/tilt vs 45° window wrap retake pair
  - `og-image.jpg` — Social share card (`1200×630` aspect)
