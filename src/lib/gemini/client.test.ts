import { describe, expect, it, vi } from "vitest";
import { PhotographyCoachService, SdkGeminiPort, type GeminiGeneratorPort } from "./client";
import type { ClientTelemetry, ImagePayload, UserProfile } from "@/lib/safety/schemas";

vi.mock("@google/genai", () => {
  return {
    Type: {
      OBJECT: "OBJECT",
      STRING: "STRING",
      NUMBER: "NUMBER",
      INTEGER: "INTEGER",
      BOOLEAN: "BOOLEAN",
      ARRAY: "ARRAY",
    },
    GoogleGenAI: vi.fn().mockImplementation(() => ({
      models: {
        generateContent: vi.fn().mockResolvedValue({
          text: JSON.stringify({
            topAction: "Step left toward the window.",
            category: "lighting",
            confidence: 0.91,
            isBalanced: false,
            safetyFlags: [],
          }),
        }),
      },
    })),
  };
});

const TELEMETRY: ClientTelemetry = {
  meanLuma: 120,
  lumaStdDev: 40,
  clippedHighlightRatio: 0.02,
  crushedShadowRatio: 0.04,
  warmToCoolRatio: 1.05,
  isBacklit: true,
  backlightDelta: -55,
  lightingCondition: "backlight",
  horizonTiltDeg: 3.5,
  headroomRatio: 0.14,
  leadRoomRatio: 0.3,
  thirdsAlignmentScore: 0.72,
  subjectBox: { x: 0.3, y: 0.2, width: 0.35, height: 0.5 },
  detectedPersonCount: 1,
};

const PROFILE: UserProfile = {
  skillLevel: "beginner",
  style: "cinematic",
  deviceType: "smartphone",
  goal: "Portraits",
  preferredLocale: "en",
  voiceGuidance: false,
  styleDnaTags: ["warm-shadows"],
};

const IMAGE: ImagePayload = {
  base64: "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQg=",
  mimeType: "image/jpeg",
  width: 640,
  height: 480,
  exifStripped: true,
};

describe("PhotographyCoachService & SdkGeminiPort", () => {
  it("invokes SdkGeminiPort and parses JSON response", async () => {
    const sdk = new SdkGeminiPort("test-key");
    const out = await sdk.generateJson<{ topAction: string }>({
      model: "gemini-2.5-flash",
      systemInstruction: "sys",
      userPrompt: "usr",
      images: [IMAGE],
      responseSchema: {} as never,
      timeoutMs: 2000,
    });
    expect(out.topAction).toContain("Step left");
  });

  it("handles realtime tip and before-after comparison with mocked Gemini port and fallbacks", async () => {
    const mockPort: GeminiGeneratorPort = {
      async generateJson<T>(params: { userPrompt: string }) {
        if (params.userPrompt.includes("MICRO-TIP")) {
          return {
            topAction: "Turn slightly toward the window.",
            category: "lighting",
            confidence: 0.89,
            isBalanced: false,
            safetyFlags: [],
          } as T;
        }
        return {
          objectiveScoreBefore: 60,
          objectiveScoreAfter: 88,
          improvedSummary: "Improved light and framing.",
          deltas: [{ axis: "lighting", status: "improved", detail: "Soft side light." }],
          unchangedStrengths: ["Steady horizon"],
          nextMicroTweak: "Hold steady.",
          safetyFlags: [],
        } as T;
      },
    };

    const service = new PhotographyCoachService({ port: mockPort });
    expect(service.isLiveAiAvailable()).toBe(true);

    const rt = await service.getRealtimeTip({
      image: IMAGE,
      telemetry: TELEMETRY,
      profile: PROFILE,
    });
    expect(rt.source).toBe("gemini");

    const ba = await service.compareBeforeAfter({
      beforeImage: IMAGE,
      afterImage: IMAGE,
      beforeTelemetry: TELEMETRY,
      afterTelemetry: { ...TELEMETRY, isBacklit: false, lightingCondition: "soft_diffused" },
      profile: PROFILE,
    });
    expect(ba.source).toBe("gemini");

    // Failing port gracefully falls back to on-device
    const failService = new PhotographyCoachService({
      port: {
        generateJson: async () => {
          throw new Error("timeout");
        },
      },
    });
    const rtFallback = await failService.getRealtimeTip({
      image: IMAGE,
      telemetry: TELEMETRY,
      profile: PROFILE,
    });
    expect(rtFallback.source).toBe("on-device");

    const baFallback = await failService.compareBeforeAfter({
      beforeImage: IMAGE,
      afterImage: IMAGE,
      beforeTelemetry: TELEMETRY,
      afterTelemetry: TELEMETRY,
      profile: PROFILE,
    });
    expect(baFallback.source).toBe("on-device");

    // Unsafe Gemini responses fall back safely
    const unsafeRealtimeService = new PhotographyCoachService({
      port: {
        generateJson: async () =>
          ({
            topAction: "You look ugly in dim light.",
            category: "lighting",
            confidence: 0.9,
            isBalanced: false,
            safetyFlags: [],
          }) as never,
      },
    });
    const safeRt = await unsafeRealtimeService.getRealtimeTip({
      image: IMAGE,
      telemetry: TELEMETRY,
      profile: PROFILE,
    });
    expect(safeRt.source).toBe("on-device");

    const unsafeBa = await unsafeRealtimeService.compareBeforeAfter({
      beforeImage: IMAGE,
      afterImage: IMAGE,
      beforeTelemetry: TELEMETRY,
      afterTelemetry: TELEMETRY,
      profile: PROFILE,
    });
    expect(unsafeBa.source).toBe("on-device");
  });
});
