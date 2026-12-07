import { describe, expect, it, vi } from "vitest";
import {
  applyFilmPreset,
  buildCssFilterString,
  computeAutoEnhanceAdjustments,
  DEFAULT_EDIT_ADJUSTMENTS,
  getTargetAspectDimensions,
  renderEditedPhotoToCanvas,
} from "./photo-editor";
import type { ClientTelemetry } from "@/lib/safety/schemas";

const BASE_TELEMETRY: ClientTelemetry = {
  meanLuma: 98,
  lumaStdDev: 45,
  clippedHighlightRatio: 0.04,
  crushedShadowRatio: 0.12,
  warmToCoolRatio: 1.02,
  isBacklit: true,
  backlightDelta: -62,
  lightingCondition: "backlight",
  horizonTiltDeg: 3.5,
  headroomRatio: 0.14,
  leadRoomRatio: 0.3,
  thirdsAlignmentScore: 0.72,
  subjectBox: null,
  detectedPersonCount: 1,
};

describe("photo-editor", () => {
  it("applies film presets and builds GPU CSS filter strings", () => {
    const coral = applyFilmPreset(DEFAULT_EDIT_ADJUSTMENTS, "coral_violet_35mm");
    expect(coral.preset).toBe("coral_violet_35mm");
    expect(coral.shadows).toBeGreaterThan(0);

    const noir = applyFilmPreset(DEFAULT_EDIT_ADJUSTMENTS, "leica_noir");
    expect(noir.saturation).toBe(-100);

    const css = buildCssFilterString({ ...coral, warmth: -20 });
    expect(css).toContain("brightness(");
    expect(css).toContain("hue-rotate(");
  });

  it("computes auto-enhance adjustments for backlight, low light, harsh noon, golden hour, and null telemetry", () => {
    const nullFix = computeAutoEnhanceAdjustments(null);
    expect(nullFix.preset).toBe("coral_violet_35mm");

    const backFix = computeAutoEnhanceAdjustments(BASE_TELEMETRY);
    expect(backFix.shadows).toBeGreaterThan(30);
    expect(backFix.rotationDeg).toBe(-3.5);

    const lowFix = computeAutoEnhanceAdjustments({
      ...BASE_TELEMETRY,
      isBacklit: false,
      lightingCondition: "low_light",
      horizonTiltDeg: 0.2,
    });
    expect(lowFix.exposure).toBeGreaterThan(20);
    expect(lowFix.rotationDeg).toBe(0);

    const noonFix = computeAutoEnhanceAdjustments({
      ...BASE_TELEMETRY,
      isBacklit: false,
      lightingCondition: "harsh_noon",
    });
    expect(noonFix.highlights).toBeLessThan(-30);

    const goldenFix = computeAutoEnhanceAdjustments({
      ...BASE_TELEMETRY,
      isBacklit: false,
      lightingCondition: "golden_hour",
    });
    expect(goldenFix.warmth).toBeGreaterThan(10);
  });

  it("computes aspect crop dimensions accurately", () => {
    expect(getTargetAspectDimensions(1200, 900, "original")).toEqual({ width: 1200, height: 900 });
    expect(getTargetAspectDimensions(1200, 900, "1:1")).toEqual({ width: 900, height: 900 });
    expect(getTargetAspectDimensions(900, 1200, "16:9")).toEqual({ width: 900, height: 506 });
    expect(getTargetAspectDimensions(1200, 900, "9:16")).toEqual({ width: 506, height: 900 });
  });

  it("renders pixel-level adjustments and vignette onto a 2D canvas", () => {
    const pixelBuf = new Uint8ClampedArray(100 * 100 * 4);
    for (let i = 0; i < 100 * 100; i++) {
      pixelBuf[i * 4] = 120;
      pixelBuf[i * 4 + 1] = 110;
      pixelBuf[i * 4 + 2] = 100;
      pixelBuf[i * 4 + 3] = 255;
    }

    const putImageData = vi.fn();
    const fillRect = vi.fn();
    const canvas = {
      width: 0,
      height: 0,
      getContext: () => ({
        save: vi.fn(),
        restore: vi.fn(),
        translate: vi.fn(),
        rotate: vi.fn(),
        scale: vi.fn(),
        drawImage: vi.fn(),
        getImageData: () => ({ data: pixelBuf }),
        putImageData,
        createRadialGradient: () => ({ addColorStop: vi.fn() }),
        fillRect,
        fillStyle: "",
      }),
    } as unknown as HTMLCanvasElement;

    const srcCanvas = { width: 800, height: 600 } as HTMLCanvasElement;
    const adj = applyFilmPreset({ ...DEFAULT_EDIT_ADJUSTMENTS, rotationDeg: 2.5, cropAspect: "1:1" }, "coral_violet_35mm");
    const out = renderEditedPhotoToCanvas(srcCanvas, canvas, adj, 800);

    expect(out.width).toBe(600);
    expect(out.height).toBe(600);
    expect(putImageData).toHaveBeenCalledOnce();
    expect(fillRect).toHaveBeenCalledOnce();
  });
});
