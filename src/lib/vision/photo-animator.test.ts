import { describe, expect, it, vi } from "vitest";
import {
  computeAnimationFrameTransform,
  DEFAULT_ANIMATION_CONFIG,
  exportAnimatedPhotoWebm,
  PHOTO_ANIMATION_PRESETS,
  renderAnimatedPhotoFrame,
} from "./photo-animator";

describe("photo-animator", () => {
  it("computes smooth transforms for every animation preset", () => {
    for (const preset of PHOTO_ANIMATION_PRESETS) {
      const start = computeAnimationFrameTransform({ ...DEFAULT_ANIMATION_CONFIG, preset: preset.id }, 0);
      const mid = computeAnimationFrameTransform({ ...DEFAULT_ANIMATION_CONFIG, preset: preset.id }, 0.5);
      const end = computeAnimationFrameTransform({ ...DEFAULT_ANIMATION_CONFIG, preset: preset.id }, 1);
      expect(start.scale).toBeGreaterThan(0.9);
      expect(mid.scale).toBeGreaterThan(0.9);
      expect(end.scale).toBeGreaterThan(0.9);
    }
  });

  it("renders animated canvas overlays for light leak, bokeh, film reel, and aperture reveal", () => {
    const ctx = {
      clearRect: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      scale: vi.fn(),
      drawImage: vi.fn(),
      createRadialGradient: () => ({ addColorStop: vi.fn() }),
      fillRect: vi.fn(),
      beginPath: vi.fn(),
      rect: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
      globalCompositeOperation: "source-over",
      fillStyle: "",
    } as unknown as CanvasRenderingContext2D;

    const src = {} as CanvasImageSource;
    for (const preset of PHOTO_ANIMATION_PRESETS) {
      renderAnimatedPhotoFrame(
        ctx,
        src,
        800,
        600,
        640,
        480,
        { ...DEFAULT_ANIMATION_CONFIG, preset: preset.id },
        0.4,
      );
    }
    expect(ctx.drawImage).toHaveBeenCalledTimes(PHOTO_ANIMATION_PRESETS.length);
  });

  it("throws descriptive error when MediaRecorder is unavailable and succeeds when mocked", async () => {
    const origRecorder = globalThis.MediaRecorder;
    // @ts-expect-error testing missing MediaRecorder
    delete globalThis.MediaRecorder;

    await expect(
      exportAnimatedPhotoWebm({
        source: {} as CanvasImageSource,
        srcWidth: 800,
        srcHeight: 600,
        config: DEFAULT_ANIMATION_CONFIG,
      }),
    ).rejects.toThrow("MediaRecorder");

    // Mock MediaRecorder + captureStream
    class MockMediaRecorder {
      static isTypeSupported = () => true;
      ondataavailable: ((e: { data: Blob }) => void) | null = null;
      onstop: (() => void) | null = null;
      onerror: (() => void) | null = null;
      start() {
        this.ondataavailable?.({ data: new Blob(["webm-bytes"], { type: "video/webm" }) });
      }
      stop() {
        this.onstop?.();
      }
    }

    globalThis.MediaRecorder = MockMediaRecorder as unknown as typeof MediaRecorder;
    HTMLCanvasElement.prototype.captureStream = vi.fn().mockReturnValue({}) as unknown as typeof HTMLCanvasElement.prototype.captureStream;

    let now = 0;
    const perfSpy = vi.spyOn(performance, "now").mockImplementation(() => now);
    const rafSpy = vi
      .spyOn(window, "requestAnimationFrame")
      .mockImplementation((cb: FrameRequestCallback) => {
        now += 1500;
        cb(now);
        return 1;
      });

    const blob = await exportAnimatedPhotoWebm({
      source: {} as CanvasImageSource,
      srcWidth: 800,
      srcHeight: 600,
      config: { ...DEFAULT_ANIMATION_CONFIG, durationSec: 3, speed: 1.5 },
    });
    expect(blob.size).toBeGreaterThan(0);

    rafSpy.mockRestore();
    perfSpy.mockRestore();
    globalThis.MediaRecorder = origRecorder;
  });
});
