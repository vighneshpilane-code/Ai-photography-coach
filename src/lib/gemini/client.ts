import { GoogleGenAI, Type, type Schema } from "@google/genai";
import { GEMINI_DEFAULTS, MIN_CONFIDENCE_THRESHOLD } from "@/lib/constants";
import {
  buildBeforeAfterPrompt,
  buildCoachingPrompt,
  buildRealtimeTipPrompt,
  buildSceneRouterPrompt,
} from "@/lib/prompts/builder";
import {
  auditBeforeAfterResponse,
  auditCoachingResponse,
  auditRealtimeTipResponse,
  buildSafeReframeCoachingResponse,
  inspectUserNoteSafety,
} from "@/lib/safety/safety-filter";
import {
  BeforeAfterResponseSchema,
  CoachingResponseSchema,
  RealtimeTipResponseSchema,
  SceneRouterResponseSchema,
  type BeforeAfterRequest,
  type BeforeAfterResponse,
  type CoachingRequest,
  type CoachingResponse,
  type ImagePayload,
  type RealtimeTipRequest,
  type RealtimeTipResponse,
  type SceneRouterResponse,
} from "@/lib/safety/schemas";
import {
  buildOnDeviceBeforeAfter,
  buildOnDeviceCoaching,
  buildOnDeviceRealtimeTip,
} from "@/lib/vision/signal-analysis";

export interface GeminiGeneratorPort {
  generateJson<T>(params: {
    model: string;
    systemInstruction: string;
    userPrompt: string;
    images?: ImagePayload[];
    responseSchema: Schema;
    timeoutMs: number;
  }): Promise<T>;
}

const SCENE_ROUTER_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    sceneType: {
      type: Type.STRING,
      enum: ["portrait", "couple", "group", "product", "food", "street", "travel", "unknown"],
    },
    confidence: { type: Type.NUMBER },
    primarySubjectCount: { type: Type.INTEGER },
    recommendedSpecialist: {
      type: Type.STRING,
      enum: ["pose", "lighting", "composition", "scene-analysis"],
    },
    rationale: { type: Type.STRING },
  },
  required: [
    "sceneType",
    "confidence",
    "primarySubjectCount",
    "recommendedSpecialist",
    "rationale",
  ],
};

const COACHING_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    sceneType: {
      type: Type.STRING,
      enum: ["portrait", "couple", "group", "product", "food", "street", "travel", "unknown"],
    },
    confidence: { type: Type.NUMBER },
    needsReframe: { type: Type.BOOLEAN },
    issues: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          category: {
            type: Type.STRING,
            enum: ["lighting", "pose", "composition", "angle", "distance", "settings", "story"],
          },
          severity: { type: Type.STRING, enum: ["critical", "important", "polish"] },
          tip: { type: Type.STRING },
          action: { type: Type.STRING },
          why: { type: Type.STRING },
        },
        required: ["category", "severity", "tip", "action", "why"],
      },
    },
    topAction: { type: Type.STRING },
    positives: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    proSettings: {
      type: Type.OBJECT,
      properties: {
        iso: { type: Type.STRING },
        aperture: { type: Type.STRING },
        shutter: { type: Type.STRING },
        ev: { type: Type.STRING },
        focalLength: { type: Type.STRING },
      },
      required: ["iso", "aperture", "shutter", "ev", "focalLength"],
    },
    lightingSummary: {
      type: Type.STRING,
      enum: ["golden_hour", "harsh_noon", "backlight", "low_light", "mixed_light", "soft_diffused"],
    },
    safetyFlags: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: [
    "sceneType",
    "confidence",
    "needsReframe",
    "issues",
    "topAction",
    "positives",
    "safetyFlags",
  ],
};

const REALTIME_TIP_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    topAction: { type: Type.STRING },
    category: {
      type: Type.STRING,
      enum: ["lighting", "pose", "composition", "angle", "distance", "settings", "story"],
    },
    confidence: { type: Type.NUMBER },
    isBalanced: { type: Type.BOOLEAN },
    safetyFlags: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: ["topAction", "category", "confidence", "isBalanced", "safetyFlags"],
};

const BEFORE_AFTER_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    objectiveScoreBefore: { type: Type.INTEGER },
    objectiveScoreAfter: { type: Type.INTEGER },
    improvedSummary: { type: Type.STRING },
    deltas: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          axis: {
            type: Type.STRING,
            enum: ["lighting", "framing", "horizon", "pose", "background"],
          },
          status: {
            type: Type.STRING,
            enum: ["improved", "unchanged", "needs_attention"],
          },
          detail: { type: Type.STRING },
        },
        required: ["axis", "status", "detail"],
      },
    },
    unchangedStrengths: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    nextMicroTweak: { type: Type.STRING },
    safetyFlags: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: [
    "objectiveScoreBefore",
    "objectiveScoreAfter",
    "improvedSummary",
    "deltas",
    "unchangedStrengths",
    "nextMicroTweak",
    "safetyFlags",
  ],
};

/**
 * Production Gemini SDK implementation using @google/genai.
 */
export class SdkGeminiPort implements GeminiGeneratorPort {
  private readonly ai: GoogleGenAI;

  constructor(apiKey: string) {
    this.ai = new GoogleGenAI({ apiKey });
  }

  async generateJson<T>(params: {
    model: string;
    systemInstruction: string;
    userPrompt: string;
    images?: ImagePayload[];
    responseSchema: Schema;
    timeoutMs: number;
  }): Promise<T> {
    const parts: Array<{ text: string } | { inlineData: { data: string; mimeType: string } }> = [
      { text: params.userPrompt },
    ];

    for (const img of params.images ?? []) {
      parts.push({
        inlineData: {
          data: img.base64,
          mimeType: img.mimeType,
        },
      });
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), params.timeoutMs);

    try {
      const result = await Promise.race([
        this.ai.models.generateContent({
          model: params.model,
          contents: [{ role: "user", parts }],
          config: {
            systemInstruction: params.systemInstruction,
            responseMimeType: "application/json",
            responseSchema: params.responseSchema,
            temperature: GEMINI_DEFAULTS.temperature,
            maxOutputTokens: GEMINI_DEFAULTS.maxOutputTokens,
          },
        }),
        new Promise<never>((_, reject) => {
          controller.signal.addEventListener("abort", () =>
            reject(new Error("Gemini request timed out")),
          );
        }),
      ]);

      const rawText = result.text;
      if (!rawText) {
        throw new Error("Empty JSON response from Gemini");
      }

      return JSON.parse(rawText) as T;
    } finally {
      clearTimeout(timer);
    }
  }
}

export class PhotographyCoachService {
  private readonly port: GeminiGeneratorPort | null;
  private readonly model: string;
  private readonly timeoutMs: number;

  constructor(options?: { port?: GeminiGeneratorPort | null; model?: string; timeoutMs?: number }) {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    const demoOverride = process.env.COACH_DEMO_MODE === "true";

    if (options && "port" in options) {
      this.port = options.port ?? null;
    } else if (!demoOverride && apiKey && apiKey !== "your_gemini_api_key_here") {
      this.port = new SdkGeminiPort(apiKey);
    } else {
      this.port = null;
    }

    this.model = options?.model || process.env.GEMINI_MODEL || GEMINI_DEFAULTS.model;
    this.timeoutMs =
      options?.timeoutMs || Number(process.env.GEMINI_TIMEOUT_MS) || GEMINI_DEFAULTS.timeoutMs;
  }

  public isLiveAiAvailable(): boolean {
    return this.port !== null;
  }

  public async analyzeScene(req: CoachingRequest): Promise<CoachingResponse> {
    const noteCheck = inspectUserNoteSafety(req.userNote);
    if (noteCheck.blockedAppearanceRequest) {
      return buildSafeReframeCoachingResponse(
        req.requestedSceneType ?? "portrait",
        "appearance_judgment_blocked",
      );
    }

    if (req.demoMode || !this.port || !req.image) {
      return buildOnDeviceCoaching(
        req.telemetry,
        req.profile,
        req.requestedSceneType ?? (req.telemetry.detectedPersonCount > 1 ? "group" : "portrait"),
        req.demoMode ? "demo" : "on-device",
      );
    }

    try {
      // Stage 1: Scene router classifies scene & selects specialized prompt module
      const routerPrompt = buildSceneRouterPrompt(req.profile, req.telemetry);
      const rawRoute = await this.port.generateJson<unknown>({
        model: this.model,
        systemInstruction: routerPrompt.systemInstruction,
        userPrompt: routerPrompt.userPrompt,
        images: [req.image],
        responseSchema: SCENE_ROUTER_RESPONSE_SCHEMA,
        timeoutMs: this.timeoutMs,
      });

      const parsedRoute = SceneRouterResponseSchema.safeParse(rawRoute);
      const route: SceneRouterResponse = parsedRoute.success
        ? parsedRoute.data
        : {
            sceneType: req.requestedSceneType ?? "portrait",
            confidence: 0.7,
            primarySubjectCount: req.telemetry.detectedPersonCount,
            recommendedSpecialist: "scene-analysis",
            rationale: "Defaulted scene routing due to fallback.",
          };

      const targetScene = req.requestedSceneType ?? route.sceneType;

      // Stage 2: Specialized coaching generation (with up to 1 safety regeneration)
      for (let attempt = 0; attempt < 2; attempt++) {
        const coachPrompt = buildCoachingPrompt({
          profile: req.profile,
          telemetry: req.telemetry,
          sceneType: targetScene,
          specialist: route.recommendedSpecialist,
          sanitizedNote:
            attempt === 0
              ? noteCheck.sanitizedNote
              : `${noteCheck.sanitizedNote} [STRICT SAFETY REMINDER: zero appearance or attractiveness words]`.trim(),
        });

        const rawCoach = await this.port.generateJson<unknown>({
          model: this.model,
          systemInstruction: coachPrompt.systemInstruction,
          userPrompt: coachPrompt.userPrompt,
          images: [req.image],
          responseSchema: COACHING_RESPONSE_SCHEMA,
          timeoutMs: this.timeoutMs,
        });

        const validated = CoachingResponseSchema.safeParse({
          ...(typeof rawCoach === "object" && rawCoach !== null ? rawCoach : {}),
          source: "gemini",
          promptVersion: "1.2.0",
        });

        if (!validated.success) {
          continue;
        }

        const candidate = validated.data;
        if (candidate.confidence < MIN_CONFIDENCE_THRESHOLD) {
          candidate.needsReframe = true;
        }

        const audit = auditCoachingResponse(candidate);
        if (audit.safe) {
          return candidate;
        }
      }

      // If safety audit failed twice, return deterministic safe reframe
      return buildSafeReframeCoachingResponse(targetScene, "post_response_safety_filtered");
    } catch {
      // Graceful degradation on quota error, timeout, or network failure
      return buildOnDeviceCoaching(
        req.telemetry,
        req.profile,
        req.requestedSceneType ?? "portrait",
        "on-device",
      );
    }
  }

  public async getRealtimeTip(req: RealtimeTipRequest): Promise<RealtimeTipResponse> {
    if (req.demoMode || !this.port || !req.image) {
      return buildOnDeviceRealtimeTip(req.telemetry, req.demoMode ? "demo" : "on-device");
    }

    try {
      const prompt = buildRealtimeTipPrompt({
        profile: req.profile,
        telemetry: req.telemetry,
        lastTip: req.lastTip,
      });

      const raw = await this.port.generateJson<unknown>({
        model: this.model,
        systemInstruction: prompt.systemInstruction,
        userPrompt: prompt.userPrompt,
        images: [req.image],
        responseSchema: REALTIME_TIP_RESPONSE_SCHEMA,
        timeoutMs: Math.min(this.timeoutMs, 6000),
      });

      const validated = RealtimeTipResponseSchema.safeParse({
        ...(typeof raw === "object" && raw !== null ? raw : {}),
        source: "gemini",
      });

      if (validated.success && auditRealtimeTipResponse(validated.data).safe) {
        return validated.data;
      }

      return buildOnDeviceRealtimeTip(req.telemetry, "on-device");
    } catch {
      return buildOnDeviceRealtimeTip(req.telemetry, "on-device");
    }
  }

  public async compareBeforeAfter(req: BeforeAfterRequest): Promise<BeforeAfterResponse> {
    if (req.demoMode || !this.port || !req.beforeImage || !req.afterImage) {
      return buildOnDeviceBeforeAfter(
        req.beforeTelemetry,
        req.afterTelemetry,
        req.demoMode ? "demo" : "on-device",
      );
    }

    try {
      const prompt = buildBeforeAfterPrompt({
        profile: req.profile,
        beforeTelemetry: req.beforeTelemetry,
        afterTelemetry: req.afterTelemetry,
      });

      const raw = await this.port.generateJson<unknown>({
        model: this.model,
        systemInstruction: prompt.systemInstruction,
        userPrompt: prompt.userPrompt,
        images: [req.beforeImage, req.afterImage],
        responseSchema: BEFORE_AFTER_RESPONSE_SCHEMA,
        timeoutMs: this.timeoutMs,
      });

      const validated = BeforeAfterResponseSchema.safeParse({
        ...(typeof raw === "object" && raw !== null ? raw : {}),
        source: "gemini",
      });

      if (validated.success && auditBeforeAfterResponse(validated.data).safe) {
        return validated.data;
      }

      return buildOnDeviceBeforeAfter(req.beforeTelemetry, req.afterTelemetry, "on-device");
    } catch {
      return buildOnDeviceBeforeAfter(req.beforeTelemetry, req.afterTelemetry, "on-device");
    }
  }
}
