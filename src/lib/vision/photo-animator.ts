export type PhotoAnimationPresetId =
  | "ken_burns"
  | "parallax_breathe"
  | "golden_light_leak"
  | "neon_bokeh"
  | "film_reel"
  | "aperture_reveal";

export interface PhotoAnimationConfig {
  preset: PhotoAnimationPresetId;
  durationSec: number; // 3, 5, 8
  speed: number; // 0.5, 1, 1.5
  intensity: number; // 0.35 to 1.0
}

export const DEFAULT_ANIMATION_CONFIG: PhotoAnimationConfig = {
  preset: "ken_burns",
  durationSec: 5,
  speed: 1,
  intensity: 0.75,
};

export interface PhotoAnimationPresetMeta {
  id: PhotoAnimationPresetId;
  label: string;
  description: string;
}

export const PHOTO_ANIMATION_PRESETS: readonly PhotoAnimationPresetMeta[] = [
  {
    id: "ken_burns",
    label: "Ken Burns Drift",
    description: "Silky 35mm cinema zoom and gentle diagonal pan",
  },
  {
    id: "parallax_breathe",
    label: "3D Depth Breathe",
    description: "Subtle breathing dolly zoom with optical focus glow",
  },
  {
    id: "golden_light_leak",
    label: "Coral Light Leak",
    description: "Warm coral & amber sunlight flare sweeping across the lens",
  },
  {
    id: "neon_bokeh",
    label: "Floating Bokeh Orbs",
    description: "Soft out-of-focus coral, violet & blue orbs drifting gently",
  },
  {
    id: "film_reel",
    label: "35mm Film Reel",
    description: "Classic cinema letterbox bars, subtle gate weave & grain",
  },
  {
    id: "aperture_reveal",
    label: "Shutter Iris Reveal",
    description: "Expanding optical aperture iris opening into sharp focus",
  },
] as const;

interface BokehOrb {
  xFrac: number;
  yFrac: number;
  radiusFrac: number;
  speedX: number;
  speedY: number;
  color: string;
}

const BOKEH_ORBS: readonly BokehOrb[] = [
  { xFrac: 0.18, yFrac: 0.72, radiusFrac: 0.08, speedX: 0.05, speedY: -0.09, color: "rgba(255, 122, 107, 0.28)" },
  { xFrac: 0.78, yFrac: 0.28, radiusFrac: 0.11, speedX: -0.04, speedY: -0.06, color: "rgba(155, 92, 255, 0.26)" },
  { xFrac: 0.48, yFrac: 0.85, radiusFrac: 0.06, speedX: 0.03, speedY: -0.11, color: "rgba(76, 141, 255, 0.26)" },
  { xFrac: 0.86, yFrac: 0.68, radiusFrac: 0.07, speedX: -0.06, speedY: -0.08, color: "rgba(255, 195, 125, 0.24)" },
  { xFrac: 0.28, yFrac: 0.32, radiusFrac: 0.09, speedX: 0.04, speedY: -0.05, color: "rgba(155, 92, 255, 0.2)" },
];

/**
 * Pure math helper computing transform parameters at normalized progress p in [0, 1].
 */
export function computeAnimationFrameTransform(
  config: PhotoAnimationConfig,
  progress: number,
): { scale: number; translateXFrac: number; translateYFrac: number; rotationDeg: number } {
  const p = Math.max(0, Math.min(1, progress));
  const amp = config.intensity;
  const smooth = 0.5 - 0.5 * Math.cos(p * Math.PI * 2);

  switch (config.preset) {
    case "ken_burns":
      return {
        scale: 1 + 0.11 * amp * p,
        translateXFrac: -0.035 * amp * p,
        translateYFrac: -0.025 * amp * p,
        rotationDeg: 0.4 * amp * p,
      };
    case "parallax_breathe":
      return {
        scale: 1 + 0.08 * amp * smooth,
        translateXFrac: Math.sin(p * Math.PI * 2) * 0.02 * amp,
        translateYFrac: Math.cos(p * Math.PI * 2) * 0.015 * amp,
        rotationDeg: Math.sin(p * Math.PI * 2) * 0.6 * amp,
      };
    case "film_reel":
      return {
        scale: 1.04 + 0.04 * amp * p,
        translateXFrac: Math.sin(p * Math.PI * 6) * 0.004 * amp,
        translateYFrac: Math.cos(p * Math.PI * 8) * 0.004 * amp,
        rotationDeg: 0,
      };
    case "aperture_reveal": {
      const easeOut = 1 - Math.pow(1 - Math.min(1, p * 1.4), 3);
      return {
        scale: 1.14 - 0.12 * amp * easeOut,
        translateXFrac: 0,
        translateYFrac: 0,
        rotationDeg: 0,
      };
    }
    case "golden_light_leak":
    case "neon_bokeh":
    default:
      return {
        scale: 1 + 0.05 * amp * smooth,
        translateXFrac: 0,
        translateYFrac: -0.012 * amp * smooth,
        rotationDeg: 0,
      };
  }
}

/**
 * Renders a single animated frame of `source` onto `ctx` for 60fps preview or WebM recording.
 */
export function renderAnimatedPhotoFrame(
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  srcWidth: number,
  srcHeight: number,
  canvasWidth: number,
  canvasHeight: number,
  config: PhotoAnimationConfig,
  progress: number,
): void {
  const tr = computeAnimationFrameTransform(config, progress);
  const coverScale = Math.max(
    canvasWidth / Math.max(1, srcWidth),
    canvasHeight / Math.max(1, srcHeight),
  );
  const drawW = srcWidth * coverScale;
  const drawH = srcHeight * coverScale;

  ctx.clearRect(0, 0, canvasWidth, canvasHeight);
  ctx.save();
  ctx.translate(
    canvasWidth / 2 + tr.translateXFrac * canvasWidth,
    canvasHeight / 2 + tr.translateYFrac * canvasHeight,
  );
  ctx.rotate((tr.rotationDeg * Math.PI) / 180);
  ctx.scale(tr.scale, tr.scale);
  ctx.drawImage(source, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();

  // Overlay effects
  if (config.preset === "golden_light_leak") {
    const sweepX = canvasWidth * (-0.2 + 1.4 * progress);
    const grad = ctx.createRadialGradient(
      sweepX,
      canvasHeight * 0.35,
      10,
      sweepX,
      canvasHeight * 0.35,
      canvasWidth * 0.55,
    );
    grad.addColorStop(0, `rgba(255, 122, 107, ${0.42 * config.intensity})`);
    grad.addColorStop(0.45, `rgba(255, 190, 110, ${0.22 * config.intensity})`);
    grad.addColorStop(1, "rgba(155, 92, 255, 0)");
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    ctx.restore();
  } else if (config.preset === "neon_bokeh") {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (const orb of BOKEH_ORBS) {
      const ox = ((orb.xFrac + orb.speedX * progress + 1) % 1) * canvasWidth;
      const oy = ((orb.yFrac + orb.speedY * progress + 1) % 1) * canvasHeight;
      const rad = orb.radiusFrac * Math.min(canvasWidth, canvasHeight);
      const grad = ctx.createRadialGradient(ox, oy, 2, ox, oy, rad);
      grad.addColorStop(0, orb.color);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(ox, oy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (config.preset === "film_reel") {
    const barH = Math.round(canvasHeight * 0.085);
    ctx.fillStyle = "#060609";
    ctx.fillRect(0, 0, canvasWidth, barH);
    ctx.fillRect(0, canvasHeight - barH, canvasWidth, barH);
  } else if (config.preset === "aperture_reveal") {
    const ease = 1 - Math.pow(1 - Math.min(1, progress * 1.6), 3);
    const openRadius = Math.hypot(canvasWidth, canvasHeight) * (0.12 + 0.55 * ease);
    ctx.save();
    ctx.fillStyle = "rgba(8, 8, 14, 0.92)";
    ctx.beginPath();
    ctx.rect(0, 0, canvasWidth, canvasHeight);
    ctx.arc(canvasWidth / 2, canvasHeight / 2, openRadius, 0, Math.PI * 2, true);
    ctx.fill();
    ctx.restore();
  }
}

/**
 * Records a looping WebM video directly in the browser via Canvas captureStream + MediaRecorder.
 */
export async function exportAnimatedPhotoWebm(params: {
  source: CanvasImageSource;
  srcWidth: number;
  srcHeight: number;
  outputWidth?: number;
  outputHeight?: number;
  config: PhotoAnimationConfig;
  onProgress?: (pct: number) => void;
}): Promise<Blob> {
  const {
    source,
    srcWidth,
    srcHeight,
    outputWidth = 960,
    outputHeight = 720,
    config,
    onProgress,
  } = params;

  if (
    typeof MediaRecorder === "undefined" ||
    typeof HTMLCanvasElement.prototype.captureStream !== "function"
  ) {
    throw new Error("In-browser video export requires MediaRecorder & canvas.captureStream support.");
  }

  const canvas = document.createElement("canvas");
  canvas.width = outputWidth;
  canvas.height = outputHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Unable to initialize 2D canvas for animation export.");
  }

  const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
    ? "video/webm;codecs=vp9"
    : "video/webm";

  const stream = canvas.captureStream(30);
  const recorder = new MediaRecorder(stream, { mimeType });
  const chunks: BlobPart[] = [];

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) {
      chunks.push(ev.data);
    }
  };

  const durationMs = Math.max(1500, (config.durationSec * 1000) / Math.max(0.5, config.speed));

  return new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: "video/webm" }));
    };
    recorder.onerror = () => {
      reject(new Error("Video recording failed in this browser."));
    };

    recorder.start();
    const startMs = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startMs;
      const progress = Math.min(1, elapsed / durationMs);
      renderAnimatedPhotoFrame(
        ctx,
        source,
        srcWidth,
        srcHeight,
        outputWidth,
        outputHeight,
        config,
        progress,
      );
      onProgress?.(Math.round(progress * 100));

      if (progress < 1) {
        requestAnimationFrame(tick);
      } else {
        recorder.stop();
      }
    };

    requestAnimationFrame(tick);
  });
}
