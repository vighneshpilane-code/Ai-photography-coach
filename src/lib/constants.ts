/**
 * Application-wide constants. No magic numbers in business logic.
 */

export const APP_NAME = "AI Personal Photography Coach";
export const APP_TAGLINE = "See Your Style. Capture Your Story.";
export const APP_VERSION = "1.0.0";

export const SUPPORTED_LOCALES = ["en", "hi"] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const SCENE_TYPES = [
  "portrait",
  "couple",
  "group",
  "product",
  "food",
  "street",
  "travel",
  "unknown",
] as const;
export type SceneType = (typeof SCENE_TYPES)[number];

export const COACHING_CATEGORIES = [
  "lighting",
  "pose",
  "composition",
  "angle",
  "distance",
  "settings",
  "story",
] as const;
export type CoachingCategory = (typeof COACHING_CATEGORIES)[number];

export const ISSUE_SEVERITIES = ["critical", "important", "polish"] as const;
export type IssueSeverity = (typeof ISSUE_SEVERITIES)[number];

export const SKILL_LEVELS = ["beginner", "intermediate", "pro"] as const;
export type SkillLevel = (typeof SKILL_LEVELS)[number];

export const PHOTO_STYLES = ["cinematic", "candid", "minimal", "vibrant"] as const;
export type PhotoStyle = (typeof PHOTO_STYLES)[number];

export const DEVICE_TYPES = ["smartphone", "mirrorless", "dslr", "compact"] as const;
export type DeviceType = (typeof DEVICE_TYPES)[number];

export const MAX_COACHING_ISSUES = 3;
export const MIN_CONFIDENCE_THRESHOLD = 0.55;

export const IMAGE_CONSTRAINTS = {
  maxDimensionPx: 1024,
  maxBytes: 2 * 1024 * 1024, // 2 MB after client-side downscaling
  jpegQuality: 0.85,
  allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"] as const,
} as const;

export const REALTIME_CONFIG = {
  sampleIntervalMs: 2000,
  minCooldownMs: 1800,
  maxTipsPerMinute: 24,
  frameMaxDimensionPx: 640,
  hudTargetFps: 60,
  poseSmoothingFactor: 0.35,
  horizonLevelToleranceDeg: 2.0,
} as const;

export const LIGHTING_THRESHOLDS = {
  lowLightMeanLuma: 60,
  overexposedMeanLuma: 210,
  highContrastStdDev: 68,
  clippedHighlightRatio: 0.14,
  crushedShadowRatio: 0.18,
  backlightCenterVsBgDelta: -42,
  warmGoldenHourRatio: 1.18,
  mixedTempVariance: 24,
} as const;

export const COMPOSITION_THRESHOLDS = {
  thirdsTolerance: 0.08,
  goldenRatio: 0.382,
  idealHeadroomMin: 0.05,
  idealHeadroomMax: 0.16,
  minLeadRoomRatio: 0.15,
  horizonTiltWarningDeg: 2.5,
  symmetryTolerance: 0.06,
} as const;

export const RATE_LIMIT_CONFIG = {
  windowMs: 60_000,
  defaultMaxRpm: 30,
} as const;

export const GEMINI_DEFAULTS = {
  model: "gemini-2.5-flash",
  timeoutMs: 12_000,
  temperature: 0.3,
  maxOutputTokens: 1024,
} as const;

export const INDEXEDDB_CONFIG = {
  dbName: "ai_photo_coach_db",
  dbVersion: 1,
  stores: {
    profile: "profile",
    consent: "consent",
    history: "session_meta",
  },
} as const;
