import type { ClientTelemetry } from "@/lib/safety/schemas";

export type CropAspectRatio = "original" | "4:3" | "1:1" | "16:9" | "9:16";
export type FilmPresetId =
  | "natural"
  | "coral_violet_35mm"
  | "golden_hour"
  | "leica_noir"
  | "crisp_editorial";

export interface PhotoEditAdjustments {
  exposure: number; // -100 to +100
  contrast: number; // -50 to +80
  highlights: number; // -100 to +100
  shadows: number; // -100 to +100
  warmth: number; // -50 to +50
  saturation: number; // -100 to +100
  vignette: number; // 0 to 100
  rotationDeg: number; // -15 to +15
  cropAspect: CropAspectRatio;
  preset: FilmPresetId;
}

export const DEFAULT_EDIT_ADJUSTMENTS: PhotoEditAdjustments = {
  exposure: 0,
  contrast: 0,
  highlights: 0,
  shadows: 0,
  warmth: 0,
  saturation: 0,
  vignette: 0,
  rotationDeg: 0,
  cropAspect: "original",
  preset: "natural",
};

export interface FilmPresetDefinition {
  id: FilmPresetId;
  label: string;
  description: string;
  adjustments: Partial<PhotoEditAdjustments>;
}

export const FILM_PRESETS: readonly FilmPresetDefinition[] = [
  {
    id: "natural",
    label: "Natural",
    description: "Clean sensor baseline with zero color shift",
    adjustments: {
      exposure: 0,
      contrast: 0,
      highlights: 0,
      shadows: 0,
      warmth: 0,
      saturation: 0,
      vignette: 0,
    },
  },
  {
    id: "coral_violet_35mm",
    label: "Coral & Violet 35mm",
    description: "Signature warm highlights with rich cinematic shadow depth",
    adjustments: {
      exposure: 6,
      contrast: 16,
      highlights: -14,
      shadows: 18,
      warmth: 14,
      saturation: 12,
      vignette: 26,
    },
  },
  {
    id: "golden_hour",
    label: "Golden Hour",
    description: "Sunlit warmth with lifted midtones and soft glow",
    adjustments: {
      exposure: 12,
      contrast: 8,
      highlights: -10,
      shadows: 24,
      warmth: 32,
      saturation: 18,
      vignette: 18,
    },
  },
  {
    id: "leica_noir",
    label: "Leica Noir B&W",
    description: "Sculpted monochrome contrast with dramatic vignette",
    adjustments: {
      exposure: 4,
      contrast: 36,
      highlights: -18,
      shadows: -10,
      warmth: 0,
      saturation: -100,
      vignette: 38,
    },
  },
  {
    id: "crisp_editorial",
    label: "Crisp Editorial",
    description: "Neutral cool balance and punchy micro-contrast",
    adjustments: {
      exposure: 5,
      contrast: 22,
      highlights: -12,
      shadows: 12,
      warmth: -12,
      saturation: 8,
      vignette: 12,
    },
  },
] as const;

export function applyFilmPreset(
  current: PhotoEditAdjustments,
  presetId: FilmPresetId,
): PhotoEditAdjustments {
  const found = FILM_PRESETS.find((p) => p.id === presetId) ?? FILM_PRESETS[0]!;
  return {
    ...current,
    ...found.adjustments,
    preset: presetId,
  };
}

/**
 * Computes deterministic auto-enhance adjustments from on-device CV telemetry
 * (levels horizon tilt, lifts shadows in backlight/low-light, recovers clipped highlights).
 */
export function computeAutoEnhanceAdjustments(
  telemetry: ClientTelemetry | null,
): PhotoEditAdjustments {
  if (!telemetry) {
    return applyFilmPreset(DEFAULT_EDIT_ADJUSTMENTS, "coral_violet_35mm");
  }

  let exposure = 0;
  let contrast = 10;
  let shadows = 12;
  let highlights = -10;
  let warmth = 6;
  let saturation = 8;

  if (telemetry.isBacklit || telemetry.lightingCondition === "backlight") {
    exposure = 14;
    shadows = 42;
    highlights = -28;
    contrast = 12;
  } else if (telemetry.lightingCondition === "low_light") {
    exposure = 26;
    shadows = 36;
    contrast = 8;
    warmth = 10;
  } else if (telemetry.lightingCondition === "harsh_noon") {
    exposure = -10;
    highlights = -38;
    shadows = 24;
    contrast = -6;
  } else if (telemetry.lightingCondition === "golden_hour") {
    warmth = 18;
    saturation = 12;
    highlights = -12;
  }

  const clampedTilt = Math.max(-15, Math.min(15, -Number(telemetry.horizonTiltDeg.toFixed(1))));

  return {
    ...DEFAULT_EDIT_ADJUSTMENTS,
    exposure,
    contrast,
    highlights,
    shadows,
    warmth,
    saturation,
    vignette: 18,
    rotationDeg: Math.abs(telemetry.horizonTiltDeg) > 0.6 ? clampedTilt : 0,
    preset: "natural",
  };
}

/**
 * Computes CSS filter string for instant GPU-accelerated live preview.
 */
export function buildCssFilterString(adj: PhotoEditAdjustments): string {
  const brightness = Math.max(0.4, Math.min(1.8, 1 + adj.exposure / 140));
  const contrast = Math.max(0.5, Math.min(1.9, 1 + adj.contrast / 100));
  const saturate = Math.max(0, Math.min(2.2, 1 + adj.saturation / 100));
  const sepia = adj.warmth > 0 ? Math.min(0.45, adj.warmth / 110) : 0;
  const hueRotate = adj.warmth < 0 ? Math.max(-18, adj.warmth * 0.35) : 0;

  return `brightness(${brightness.toFixed(2)}) contrast(${contrast.toFixed(2)}) saturate(${saturate.toFixed(2)}) sepia(${sepia.toFixed(2)}) hue-rotate(${hueRotate.toFixed(1)}deg)`;
}

export function getTargetAspectDimensions(
  srcWidth: number,
  srcHeight: number,
  aspect: CropAspectRatio,
): { width: number; height: number } {
  if (aspect === "original") {
    return { width: srcWidth, height: srcHeight };
  }
  const ratioMap: Record<Exclude<CropAspectRatio, "original">, number> = {
    "4:3": 4 / 3,
    "1:1": 1,
    "16:9": 16 / 9,
    "9:16": 9 / 16,
  };
  const targetRatio = ratioMap[aspect];
  const srcRatio = srcWidth / Math.max(1, srcHeight);

  if (srcRatio > targetRatio) {
    return {
      width: Math.round(srcHeight * targetRatio),
      height: srcHeight,
    };
  }
  return {
    width: srcWidth,
    height: Math.round(srcWidth / targetRatio),
  };
}

/**
 * Applies pixel-accurate tone, shadow/highlight recovery, warmth, vignette, rotation,
 * and aspect crop onto an HTMLCanvasElement (100% client-side, EXIF stripped).
 */
export function renderEditedPhotoToCanvas(
  source: HTMLImageElement | HTMLCanvasElement,
  canvas: HTMLCanvasElement,
  adj: PhotoEditAdjustments,
  maxOutputDim = 1280,
): { width: number; height: number } {
  const rawW =
    source instanceof HTMLImageElement ? source.naturalWidth || source.width : source.width;
  const rawH =
    source instanceof HTMLImageElement ? source.naturalHeight || source.height : source.height;

  const cropped = getTargetAspectDimensions(rawW || 800, rawH || 600, adj.cropAspect);
  const scale = Math.min(1, maxOutputDim / Math.max(cropped.width, cropped.height, 1));
  const outW = Math.max(64, Math.round(cropped.width * scale));
  const outH = Math.max(64, Math.round(cropped.height * scale));

  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("2D canvas context unavailable for photo editing.");
  }

  // Compute zoom-to-fill scale so rotated corners never reveal empty edges
  const rad = (adj.rotationDeg * Math.PI) / 180;
  const absCos = Math.abs(Math.cos(rad));
  const absSin = Math.abs(Math.sin(rad));
  const coverScale = Math.max(
    1,
    (outW * absCos + outH * absSin) / outW,
    (outW * absSin + outH * absCos) / outH,
  );

  // Source cover crop
  const srcScale = Math.max(outW / Math.max(1, rawW), outH / Math.max(1, rawH));
  const drawW = rawW * srcScale;
  const drawH = rawH * srcScale;

  ctx.save();
  ctx.translate(outW / 2, outH / 2);
  ctx.rotate(rad);
  ctx.scale(coverScale, coverScale);
  ctx.drawImage(source, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();

  // Pixel-level tone, highlights/shadows, warmth & saturation pass
  const imgData = ctx.getImageData(0, 0, outW, outH);
  const data = imgData.data;

  const expFactor = 1 + adj.exposure / 120;
  const contrastFactor = Math.pow((100 + adj.contrast) / 100, 1.3);
  const satFactor = Math.max(0, 1 + adj.saturation / 100);
  const warmShift = adj.warmth * 0.75;
  const shadowLift = adj.shadows * 0.55;
  const highlightPull = adj.highlights * 0.55;
  const isCoralViolet = adj.preset === "coral_violet_35mm";

  for (let i = 0; i < data.length; i += 4) {
    let r = (data[i] ?? 0) * expFactor;
    let g = (data[i + 1] ?? 0) * expFactor;
    let b = (data[i + 2] ?? 0) * expFactor;

    const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const normLuma = luma / 255;

    // Shadow & highlight curves
    const shadowWeight = Math.pow(Math.max(0, 1 - normLuma), 2);
    const highlightWeight = Math.pow(Math.min(1, normLuma), 2);
    const toneDelta = shadowLift * shadowWeight + highlightPull * highlightWeight;
    r += toneDelta;
    g += toneDelta;
    b += toneDelta;

    // Warmth
    r += warmShift;
    b -= warmShift * 0.85;

    // Signature coral/violet split-tone
    if (isCoralViolet) {
      r += 10 * highlightWeight + 4 * shadowWeight;
      b += 12 * shadowWeight;
    }

    // Contrast around midpoint 128
    r = (r - 128) * contrastFactor + 128;
    g = (g - 128) * contrastFactor + 128;
    b = (b - 128) * contrastFactor + 128;

    // Saturation
    const midLuma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    r = midLuma + (r - midLuma) * satFactor;
    g = midLuma + (g - midLuma) * satFactor;
    b = midLuma + (b - midLuma) * satFactor;

    data[i] = Math.max(0, Math.min(255, Math.round(r)));
    data[i + 1] = Math.max(0, Math.min(255, Math.round(g)));
    data[i + 2] = Math.max(0, Math.min(255, Math.round(b)));
  }

  ctx.putImageData(imgData, 0, 0);

  // Optical vignette overlay
  if (adj.vignette > 0) {
    const grad = ctx.createRadialGradient(
      outW / 2,
      outH / 2,
      Math.min(outW, outH) * 0.28,
      outW / 2,
      outH / 2,
      Math.max(outW, outH) * 0.72,
    );
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(1, `rgba(5,5,10,${(adj.vignette / 130).toFixed(3)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, outW, outH);
  }

  return { width: outW, height: outH };
}
