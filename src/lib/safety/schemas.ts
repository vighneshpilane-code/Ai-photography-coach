import { z } from "zod";
import {
  COACHING_CATEGORIES,
  DEVICE_TYPES,
  IMAGE_CONSTRAINTS,
  ISSUE_SEVERITIES,
  MAX_COACHING_ISSUES,
  PHOTO_STYLES,
  SCENE_TYPES,
  SKILL_LEVELS,
} from "@/lib/constants";

export const SceneTypeSchema = z.enum(SCENE_TYPES);
export type SceneType = z.infer<typeof SceneTypeSchema>;
export const CoachingCategorySchema = z.enum(COACHING_CATEGORIES);
export const IssueSeveritySchema = z.enum(ISSUE_SEVERITIES);
export const SkillLevelSchema = z.enum(SKILL_LEVELS);
export const PhotoStyleSchema = z.enum(PHOTO_STYLES);
export const DeviceTypeSchema = z.enum(DEVICE_TYPES);

export const ConsentStateSchema = z.object({
  cameraAllowed: z.boolean(),
  microphoneAllowed: z.boolean(),
  sendFramesToAi: z.boolean(),
  consentedAt: z.string().nullable(),
});
export type ConsentState = z.infer<typeof ConsentStateSchema>;

export const UserProfileSchema = z.object({
  skillLevel: SkillLevelSchema.default("beginner"),
  style: PhotoStyleSchema.default("cinematic"),
  deviceType: DeviceTypeSchema.default("smartphone"),
  goal: z.string().min(2).max(120).default("Natural portraits & travel stories"),
  preferredLocale: z.enum(["en", "hi"]).default("en"),
  voiceGuidance: z.boolean().default(false),
  styleDnaTags: z.array(z.string().max(40)).max(6).default(["warm-shadows", "clean-frames"]),
});
export type UserProfile = z.infer<typeof UserProfileSchema>;

export const BoundingBoxSchema = z.object({
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
  width: z.number().min(0).max(1),
  height: z.number().min(0).max(1),
});
export type NormalizedBox = z.infer<typeof BoundingBoxSchema>;

export const LightingConditionSchema = z.enum([
  "golden_hour",
  "harsh_noon",
  "backlight",
  "low_light",
  "mixed_light",
  "soft_diffused",
]);
export type LightingCondition = z.infer<typeof LightingConditionSchema>;

export const ClientTelemetrySchema = z.object({
  meanLuma: z.number().min(0).max(255),
  lumaStdDev: z.number().min(0).max(128),
  clippedHighlightRatio: z.number().min(0).max(1),
  crushedShadowRatio: z.number().min(0).max(1),
  warmToCoolRatio: z.number().min(0).max(5),
  isBacklit: z.boolean(),
  backlightDelta: z.number().min(-255).max(255),
  lightingCondition: LightingConditionSchema,
  horizonTiltDeg: z.number().min(-90).max(90),
  headroomRatio: z.number().min(0).max(1).nullable(),
  leadRoomRatio: z.number().min(0).max(1).nullable(),
  thirdsAlignmentScore: z.number().min(0).max(1),
  subjectBox: BoundingBoxSchema.nullable(),
  detectedPersonCount: z.number().int().min(0).max(20).default(0),
});
export type ClientTelemetry = z.infer<typeof ClientTelemetrySchema>;

export const ImagePayloadSchema = z.object({
  base64: z
    .string()
    .min(16)
    .max(Math.ceil(IMAGE_CONSTRAINTS.maxBytes * 1.4)),
  mimeType: z.enum(IMAGE_CONSTRAINTS.allowedMimeTypes),
  width: z.number().int().min(64).max(4096),
  height: z.number().int().min(64).max(4096),
  exifStripped: z.literal(true),
});
export type ImagePayload = z.infer<typeof ImagePayloadSchema>;

export const CoachingIssueSchema = z.object({
  category: CoachingCategorySchema,
  severity: IssueSeveritySchema,
  tip: z.string().min(4).max(220),
  action: z.string().min(4).max(200),
  why: z.string().min(8).max(360),
});
export type CoachingIssue = z.infer<typeof CoachingIssueSchema>;

export const ProSettingsSchema = z.object({
  iso: z.string().max(24),
  aperture: z.string().max(24),
  shutter: z.string().max(24),
  ev: z.string().max(24),
  focalLength: z.string().max(24),
});
export type ProSettings = z.infer<typeof ProSettingsSchema>;

export const CoachingResponseSchema = z.object({
  sceneType: SceneTypeSchema,
  confidence: z.number().min(0).max(1),
  needsReframe: z.boolean().default(false),
  issues: z.array(CoachingIssueSchema).max(MAX_COACHING_ISSUES),
  topAction: z.string().min(4).max(220),
  positives: z.array(z.string().min(4).max(180)).max(4),
  proSettings: ProSettingsSchema.optional(),
  lightingSummary: LightingConditionSchema.optional(),
  safetyFlags: z.array(z.string().max(64)).default([]),
  source: z.enum(["gemini", "on-device", "demo"]).default("on-device"),
  promptVersion: z.string().default("1.2.0"),
});
export type CoachingResponse = z.infer<typeof CoachingResponseSchema>;

export const CoachingRequestSchema = z.object({
  image: ImagePayloadSchema.optional(),
  telemetry: ClientTelemetrySchema,
  profile: UserProfileSchema,
  requestedSceneType: SceneTypeSchema.optional(),
  userNote: z.string().max(240).optional(),
  demoMode: z.boolean().optional(),
});
export type CoachingRequest = z.infer<typeof CoachingRequestSchema>;

export const RealtimeTipRequestSchema = z.object({
  image: ImagePayloadSchema.optional(),
  telemetry: ClientTelemetrySchema,
  profile: UserProfileSchema,
  lastTip: z.string().max(160).optional(),
  demoMode: z.boolean().optional(),
});
export type RealtimeTipRequest = z.infer<typeof RealtimeTipRequestSchema>;

export const RealtimeTipResponseSchema = z.object({
  topAction: z.string().min(4).max(140),
  category: CoachingCategorySchema,
  confidence: z.number().min(0).max(1),
  isBalanced: z.boolean(),
  safetyFlags: z.array(z.string()).default([]),
  source: z.enum(["gemini", "on-device", "demo"]).default("on-device"),
});
export type RealtimeTipResponse = z.infer<typeof RealtimeTipResponseSchema>;

export const BeforeAfterRequestSchema = z.object({
  beforeImage: ImagePayloadSchema.optional(),
  afterImage: ImagePayloadSchema.optional(),
  beforeTelemetry: ClientTelemetrySchema,
  afterTelemetry: ClientTelemetrySchema,
  profile: UserProfileSchema,
  demoMode: z.boolean().optional(),
});
export type BeforeAfterRequest = z.infer<typeof BeforeAfterRequestSchema>;

export const BeforeAfterDeltaSchema = z.object({
  axis: z.enum(["lighting", "framing", "horizon", "pose", "background"]),
  status: z.enum(["improved", "unchanged", "needs_attention"]),
  detail: z.string().min(4).max(220),
});

export const BeforeAfterResponseSchema = z.object({
  objectiveScoreBefore: z.number().int().min(0).max(100),
  objectiveScoreAfter: z.number().int().min(0).max(100),
  improvedSummary: z.string().min(6).max(260),
  deltas: z.array(BeforeAfterDeltaSchema).min(1).max(5),
  unchangedStrengths: z.array(z.string().max(160)).max(3),
  nextMicroTweak: z.string().min(4).max(200),
  safetyFlags: z.array(z.string()).default([]),
  source: z.enum(["gemini", "on-device", "demo"]).default("on-device"),
});
export type BeforeAfterResponse = z.infer<typeof BeforeAfterResponseSchema>;

export const SceneRouterResponseSchema = z.object({
  sceneType: SceneTypeSchema,
  confidence: z.number().min(0).max(1),
  primarySubjectCount: z.number().int().min(0).max(50),
  recommendedSpecialist: z.enum(["pose", "lighting", "composition", "scene-analysis"]),
  rationale: z.string().min(4).max(220),
});
export type SceneRouterResponse = z.infer<typeof SceneRouterResponseSchema>;
