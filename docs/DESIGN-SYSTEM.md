# Design System & Motion Tokens

## Visual Identity

- **Themes**: Dark-first cinematic palette (`#07080d` canvas, `#0e111a` elevated) with smooth light theme (`#f7f8fc`) switch.
- **Brand Accents**: Coral (`#ff6b6b`) → Violet (`#8b5cf6`) → Blue (`#3b82f6`).
- **Surfaces**: Glassmorphism cards (`backdrop-blur`, 1px gradient borders, subtle aurora gradient + 2–3% film grain).
- **Typography**: `Space Grotesk` display headings (`clamp()` fluid scale) + `Plus Jakarta Sans` UI copy.
- **Accessibility**: 44px+ minimum tap targets, high-contrast focus rings, `prefers-reduced-motion` parity, WCAG 2.2 AA.

## Motion Tokens (`src/lib/motion/tokens.ts`)

- **Durations**: `instant` (150ms), `fast` (220ms), `normal` (350ms), `moderate` (450ms), `slow` (600ms).
- **Easings**: Custom cubic-bezier (`standard`, `entrance`, `exit`, `smooth`) + Framer Motion `SPRINGS` (`snappy`, `gentle`, `bouncy`).
- **GPU-Only Rule**: All animations transform `translate3d` / `scale` / `opacity` only; 60fps Canvas HUD runs via `requestAnimationFrame` + refs with zero React re-renders per frame.
