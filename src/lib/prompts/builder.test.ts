import { describe, expect, it } from "vitest";
import {
  buildBeforeAfterPrompt,
  buildCoachingPrompt,
  buildRealtimeTipPrompt,
  buildSceneRouterPrompt,
  clearPromptCache,
  loadPromptModule,
} from "./builder";
import type { ClientTelemetry, UserProfile } from "@/lib/safety/schemas";

const TELEMETRY: ClientTelemetry = {
  meanLuma: 118,
  lumaStdDev: 42,
  clippedHighlightRatio: 0.03,
  crushedShadowRatio: 0.05,
  warmToCoolRatio: 1.1,
  isBacklit: true,
  backlightDelta: -58,
  lightingCondition: "backlight",
  horizonTiltDeg: 3.1,
  headroomRatio: 0.21,
  leadRoomRatio: 0.32,
  thirdsAlignmentScore: 0.72,
  subjectBox: { x: 0.3, y: 0.21, width: 0.35, height: 0.5 },
  detectedPersonCount: 1,
};

const PROFILE: UserProfile = {
  skillLevel: "pro",
  style: "cinematic",
  deviceType: "mirrorless",
  goal: "Street portraits",
  preferredLocale: "en",
  voiceGuidance: false,
  styleDnaTags: ["warm-shadows"],
};

describe("prompts/builder", () => {
  it("loads versioned prompt modules and strips frontmatter", () => {
    clearPromptCache();
    const base = loadPromptModule("system.base");
    expect(base).toContain("ZERO APPEARANCE JUDGMENT");
    expect(base).not.toMatch(/^---/);
    expect(loadPromptModule("system.base")).toBe(base);
    expect(loadPromptModule("nonexistent" as never)).toContain("Task module: nonexistent");
  });

  it("interpolates context variables across router, coach, realtime, and before/after prompts", () => {
    const router = buildSceneRouterPrompt(PROFILE, TELEMETRY);
    expect(router.systemInstruction).toContain("pro");
    expect(router.userPrompt).toContain("lightingCondition=backlight");

    const coach = buildCoachingPrompt({
      profile: PROFILE,
      telemetry: TELEMETRY,
      sceneType: "portrait",
      specialist: "lighting",
      sanitizedNote: "Cafe window scene",
    });
    expect(coach.userPrompt).toContain("portrait");
    expect(coach.userPrompt).toContain("Cafe window scene");
    expect(coach.userPrompt).toContain("SPECIALIZED LIGHTING ANALYSIS");

    const rt = buildRealtimeTipPrompt({ profile: PROFILE, telemetry: TELEMETRY, lastTip: "Hold" });
    expect(rt.userPrompt).toContain("12 words");

    const ba = buildBeforeAfterPrompt({
      profile: PROFILE,
      beforeTelemetry: TELEMETRY,
      afterTelemetry: { ...TELEMETRY, isBacklit: false, lightingCondition: "soft_diffused" },
    });
    expect(ba.userPrompt).toContain("soft_diffused");
  });
});
