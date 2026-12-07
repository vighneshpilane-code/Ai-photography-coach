import type { Transition, Variants } from "framer-motion";

/**
 * Motion tokens for GPU-accelerated animations (transform + opacity only).
 * Durations stay strictly within 150ms–600ms for snappy, responsive feedback.
 */
export const DURATIONS = {
  instant: 0.15,
  fast: 0.22,
  normal: 0.35,
  moderate: 0.45,
  slow: 0.6,
} as const;

export const EASINGS = {
  standard: [0.22, 1, 0.36, 1] as const,
  entrance: [0.16, 1, 0.3, 1] as const,
  exit: [0.4, 0, 1, 1] as const,
  smooth: [0.25, 0.1, 0.25, 1] as const,
} as const;

export const SPRINGS = {
  snappy: { type: "spring", stiffness: 420, damping: 30, mass: 0.8 } satisfies Transition,
  gentle: { type: "spring", stiffness: 260, damping: 26, mass: 1 } satisfies Transition,
  bouncy: { type: "spring", stiffness: 360, damping: 20, mass: 0.9 } satisfies Transition,
} as const;

export const REDUCED_TRANSITION: Transition = {
  duration: DURATIONS.instant,
  ease: "linear",
};

export const VARIANTS: Record<string, Variants> = {
  fadeIn: {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { duration: DURATIONS.normal, ease: EASINGS.standard },
    },
    exit: {
      opacity: 0,
      transition: { duration: DURATIONS.fast, ease: EASINGS.exit },
    },
  },
  slideUp: {
    hidden: { opacity: 0, y: 18 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: DURATIONS.moderate, ease: EASINGS.entrance },
    },
    exit: {
      opacity: 0,
      y: -12,
      transition: { duration: DURATIONS.fast, ease: EASINGS.exit },
    },
  },
  scalePop: {
    hidden: { opacity: 0, scale: 0.94 },
    visible: {
      opacity: 1,
      scale: 1,
      transition: SPRINGS.snappy,
    },
    exit: {
      opacity: 0,
      scale: 0.96,
      transition: { duration: DURATIONS.fast, ease: EASINGS.exit },
    },
  },
  tipCard: {
    hidden: { opacity: 0, x: 24, scale: 0.96 },
    visible: {
      opacity: 1,
      x: 0,
      scale: 1,
      transition: SPRINGS.snappy,
    },
    exit: {
      opacity: 0,
      x: -16,
      scale: 0.96,
      transition: { duration: DURATIONS.fast, ease: EASINGS.exit },
    },
  },
  staggerContainer: {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.08,
        delayChildren: 0.05,
      },
    },
  },
};

export const VIEWPORT_ONCE = {
  once: true,
  amount: 0.2,
} as const;

/**
 * Returns reduced-motion safe transition when user prefers reduced motion.
 */
export function getAccessibleTransition(
  prefersReducedMotion: boolean | null,
  normalTransition: Transition = { duration: DURATIONS.normal, ease: EASINGS.standard },
): Transition {
  return prefersReducedMotion ? REDUCED_TRANSITION : normalTransition;
}
