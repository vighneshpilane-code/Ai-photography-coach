import { describe, expect, it } from "vitest";
import {
  analyzeCompositionGeometry,
  buildClientTelemetry,
  buildOnDeviceBeforeAfter,
  buildOnDeviceCoaching,
  buildOnDeviceRealtimeTip,
  computeLuminanceHistogram,
  computeObjectiveTechnicalScore,
  detectBacklightAndCondition,
} from "./signal-analysis";
import type { UserProfile } from "@/lib/safety/schemas";

function makeSolidBuffer(
  width: number,
  height: number,
  r: number,
  g: number,
  b: number,
): Uint8ClampedArray {
  const buf = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const idx = i * 4;
    buf[idx] = r;
    buf[idx + 1] = g;
    buf[idx + 2] = b;
    buf[idx + 3] = 255;
  }
  return buf;
}

function makeBacklitBuffer(width: number, height: number): Uint8ClampedArray {
  const buf = makeSolidBuffer(width, height, 245, 245, 245); // bright bg
  const minX = Math.floor(width * 0.35);
  const maxX = Math.floor(width * 0.65);
  const minY = Math.floor(height * 0.25);
  const maxY = Math.floor(height * 0.75);
  for (let y = minY; y < maxY; y++) {
    for (let x = minX; x < maxX; x++) {
      const idx = (y * width + x) * 4;
      buf[idx] = 28;
      buf[idx + 1] = 28;
      buf[idx + 2] = 32;
    }
  }
  return buf;
}

const DEFAULT_PROFILE: UserProfile = {
  skillLevel: "beginner",
  style: "cinematic",
  deviceType: "smartphone",
  goal: "Portraits",
  preferredLocale: "en",
  voiceGuidance: false,
  styleDnaTags: ["warm-shadows"],
};

describe("signal-analysis", () => {
  it("computes luminance histogram and detects low light", () => {
    const dark = makeSolidBuffer(64, 64, 15, 18, 22);
    const hist = computeLuminanceHistogram(dark, 64, 64);
    expect(hist.meanLuma).toBeLessThan(30);
    expect(hist.crushedShadowRatio).toBeGreaterThan(0.9);

    const back = detectBacklightAndCondition(dark, 64, 64, hist);
    expect(back.lightingCondition).toBe("low_light");
    expect(back.isBacklit).toBe(false);
  });

  it("detects strong backlight when foreground is much darker than bright perimeter", () => {
    const rgba = makeBacklitBuffer(100, 100);
    const hist = computeLuminanceHistogram(rgba, 100, 100);
    const back = detectBacklightAndCondition(rgba, 100, 100, hist, {
      x: 0.35,
      y: 0.25,
      width: 0.3,
      height: 0.5,
    });
    expect(back.isBacklit).toBe(true);
    expect(back.backlightDelta).toBeLessThan(-100);
    expect(back.lightingCondition).toBe("backlight");
  });

  it("detects warm golden hour ratio and mixed lighting", () => {
    const warm = makeSolidBuffer(64, 64, 210, 165, 120);
    const hist = computeLuminanceHistogram(warm, 64, 64);
    const cond = detectBacklightAndCondition(warm, 64, 64, hist);
    expect(cond.lightingCondition).toBe("golden_hour");

    // Half warm, half cool -> mixed light
    const mixed = new Uint8ClampedArray(64 * 64 * 4);
    for (let y = 0; y < 64; y++) {
      for (let x = 0; x < 64; x++) {
        const idx = (y * 64 + x) * 4;
        if (x < 32) {
          mixed[idx] = 220;
          mixed[idx + 1] = 170;
          mixed[idx + 2] = 90;
        } else {
          mixed[idx] = 120;
          mixed[idx + 1] = 165;
          mixed[idx + 2] = 220;
        }
        mixed[idx + 3] = 255;
      }
    }
    const mixedHist = computeLuminanceHistogram(mixed, 64, 64);
    const mixedCond = detectBacklightAndCondition(mixed, 64, 64, mixedHist);
    expect(mixedCond.lightingCondition).toBe("mixed_light");
  });

  it("evaluates composition geometry, thirds, headroom, and horizon tilt", () => {
    const comp = analyzeCompositionGeometry(
      { x: 0.2, y: 0.12, width: 0.26, height: 0.5 },
      0.8,
      "right",
    );
    expect(comp.isHorizonLevel).toBe(true);
    expect(comp.headroomRatio).toBeCloseTo(0.12);
    expect(comp.leadRoomRatio).toBeCloseTo(0.54);
    expect(comp.thirdsAlignmentScore).toBeGreaterThan(0.7);

    const tilted = analyzeCompositionGeometry(null, 6.2);
    expect(tilted.isHorizonLevel).toBe(false);
    expect(tilted.headroomRatio).toBeNull();

    const leftFacing = analyzeCompositionGeometry(
      { x: 0.25, y: 0.12, width: 0.26, height: 0.5 },
      0.5,
      "left",
    );
    expect(leftFacing.leadRoomRatio).toBeCloseTo(0.25);
  });

  it("returns uncertain reframe coaching when frame is pitch black", () => {
    const black = makeSolidBuffer(64, 64, 2, 2, 2);
    const telemetry = buildClientTelemetry({ rgba: black, width: 64, height: 64 });
    const res = buildOnDeviceCoaching(telemetry, DEFAULT_PROFILE, "portrait");
    expect(res.needsReframe).toBe(true);
    expect(res.confidence).toBeLessThan(0.55);
    expect(res.sceneType).toBe("unknown");
  });

  it("generates max 3 issues and adapts vocabulary for Pro mode", () => {
    const rgba = makeBacklitBuffer(80, 80);
    const telemetry = buildClientTelemetry({
      rgba,
      width: 80,
      height: 80,
      horizonTiltDeg: 4.5,
      subjectBox: { x: 0.35, y: 0.28, width: 0.3, height: 0.5 },
    });
    const res = buildOnDeviceCoaching(
      telemetry,
      { ...DEFAULT_PROFILE, skillLevel: "pro" },
      "portrait",
    );
    expect(res.issues.length).toBeLessThanOrEqual(3);
    expect(res.issues[0]?.category).toBe("lighting");
    expect(res.proSettings?.iso).toBeDefined();
  });

  it("builds concise realtime tips and objective before/after score deltas", () => {
    const beforeBuf = makeBacklitBuffer(80, 80);
    const afterBuf = makeSolidBuffer(80, 80, 170, 150, 130);

    const beforeTel = buildClientTelemetry({
      rgba: beforeBuf,
      width: 80,
      height: 80,
      horizonTiltDeg: 5.0,
    });
    const afterTel = buildClientTelemetry({
      rgba: afterBuf,
      width: 80,
      height: 80,
      horizonTiltDeg: 0.3,
    });

    const tip = buildOnDeviceRealtimeTip(beforeTel);
    expect(tip.isBalanced).toBe(false);
    expect(tip.topAction.split(" ").length).toBeLessThanOrEqual(14);

    const balancedTip = buildOnDeviceRealtimeTip(afterTel);
    expect(balancedTip.isBalanced).toBe(true);

    const scoreBefore = computeObjectiveTechnicalScore(beforeTel);
    const scoreAfter = computeObjectiveTechnicalScore(afterTel);
    expect(scoreAfter).toBeGreaterThan(scoreBefore);

    const comp = buildOnDeviceBeforeAfter(beforeTel, afterTel);
    expect(comp.objectiveScoreAfter).toBeGreaterThan(comp.objectiveScoreBefore);
    expect(comp.deltas.some((d) => d.status === "improved")).toBe(true);
  });

  it("handles harsh noon, low light, mixed light, blown-out frames, and realtime edge cases", () => {
    // Blown-out overexposed frame (>250)
    const white = makeSolidBuffer(64, 64, 254, 254, 254);
    const whiteTel = buildClientTelemetry({ rgba: white, width: 64, height: 64 });
    const whiteCoach = buildOnDeviceCoaching(whiteTel, DEFAULT_PROFILE, "travel");
    expect(whiteCoach.needsReframe).toBe(true);

    // Harsh noon with high contrast & clipped highlights
    const harshTel = {
      ...whiteTel,
      meanLuma: 185,
      lumaStdDev: 78,
      clippedHighlightRatio: 0.22,
      lightingCondition: "harsh_noon" as const,
      horizonTiltDeg: -4.2,
      headroomRatio: 0.25,
      thirdsAlignmentScore: 0.4,
    };
    const harshCoach = buildOnDeviceCoaching(
      harshTel,
      { ...DEFAULT_PROFILE, skillLevel: "pro", style: "candid" },
      "couple",
    );
    expect(harshCoach.issues.length).toBeLessThanOrEqual(3);
    expect(harshCoach.proSettings?.shutter).toBe("1/1000s");

    const harshRt = buildOnDeviceRealtimeTip({
      ...harshTel,
      horizonTiltDeg: 0.4,
      headroomRatio: 0.1,
    });
    expect(harshRt.topAction).toContain("open shade");

    const lowRt = buildOnDeviceRealtimeTip({ ...harshTel, meanLuma: 15 });
    expect(lowRt.category).toBe("lighting");

    const tiltRt = buildOnDeviceRealtimeTip({
      ...harshTel,
      lightingCondition: "soft_diffused",
      horizonTiltDeg: 4.0,
    });
    expect(tiltRt.topAction).toContain("left");

    const tiltRightRt = buildOnDeviceRealtimeTip({
      ...harshTel,
      lightingCondition: "soft_diffused",
      horizonTiltDeg: -4.0,
    });
    expect(tiltRightRt.topAction).toContain("right");

    const headroomRt = buildOnDeviceRealtimeTip({
      ...harshTel,
      lightingCondition: "soft_diffused",
      horizonTiltDeg: 0.5,
      headroomRatio: 0.25,
    });
    expect(headroomRt.topAction).toContain("trim extra space");

    // Low light & mixed light pro settings
    const lowCoach = buildOnDeviceCoaching(
      {
        ...harshTel,
        meanLuma: 40,
        lightingCondition: "low_light",
        horizonTiltDeg: 0,
        headroomRatio: 0.1,
      },
      { ...DEFAULT_PROFILE, skillLevel: "pro" },
      "street",
    );
    expect(lowCoach.proSettings?.iso).toBe("ISO 800");

    const mixedCoach = buildOnDeviceCoaching(
      {
        ...harshTel,
        meanLuma: 120,
        lightingCondition: "mixed_light",
        horizonTiltDeg: 0,
        headroomRatio: 0.1,
        thirdsAlignmentScore: 0.8,
      },
      DEFAULT_PROFILE,
      "food",
    );
    expect(mixedCoach.issues[0]?.category).toBe("lighting");

    // Before/After needs_attention branch
    const worseAfter = buildOnDeviceBeforeAfter(
      { ...harshTel, isBacklit: false, lightingCondition: "soft_diffused", horizonTiltDeg: 0.2 },
      { ...harshTel, isBacklit: true, lightingCondition: "backlight", horizonTiltDeg: 4.5 },
    );
    expect(worseAfter.deltas.some((d) => d.status === "needs_attention")).toBe(true);
  });
});
