import {
  COMPOSITION_THRESHOLDS,
  LIGHTING_THRESHOLDS,
  MAX_COACHING_ISSUES,
  MIN_CONFIDENCE_THRESHOLD,
} from "@/lib/constants";
import type {
  BeforeAfterResponse,
  ClientTelemetry,
  CoachingIssue,
  CoachingResponse,
  LightingCondition,
  NormalizedBox,
  ProSettings,
  RealtimeTipResponse,
  SceneType,
  UserProfile,
} from "@/lib/safety/schemas";

export interface HistogramMetrics {
  histogram: Uint32Array;
  meanLuma: number;
  lumaStdDev: number;
  clippedHighlightRatio: number;
  crushedShadowRatio: number;
  warmToCoolRatio: number;
  mixedTempVariance: number;
}

/**
 * Computes perceptual luminance histogram (Rec. 709) and color temperature balance
 * directly on client RGBA pixel buffers without allocating large arrays.
 */
export function computeLuminanceHistogram(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
): HistogramMetrics {
  const totalPixels = Math.max(1, width * height);
  const histogram = new Uint32Array(256);

  let sumLuma = 0;
  let sumSqLuma = 0;
  let clippedCount = 0;
  let crushedCount = 0;
  let sumRed = 0;
  let sumBlue = 0;
  let leftWarmSum = 0;
  let rightWarmSum = 0;
  let leftCount = 0;
  let rightCount = 0;

  const stride = Math.max(1, Math.floor(totalPixels / 16384)); // sample up to ~16k pixels for 60fps HUD
  let sampled = 0;

  for (let i = 0; i < totalPixels; i += stride) {
    const idx = i * 4;
    const r = rgba[idx] ?? 0;
    const g = rgba[idx + 1] ?? 0;
    const b = rgba[idx + 2] ?? 0;

    const luma = Math.min(255, Math.max(0, Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b)));
    histogram[luma] = (histogram[luma] ?? 0) + 1;

    sumLuma += luma;
    sumSqLuma += luma * luma;
    if (luma >= 245) clippedCount++;
    if (luma <= 18) crushedCount++;

    sumRed += r;
    sumBlue += b;

    const x = i % Math.max(1, width);
    const warmth = r - b;
    if (x < width / 2) {
      leftWarmSum += warmth;
      leftCount++;
    } else {
      rightWarmSum += warmth;
      rightCount++;
    }

    sampled++;
  }

  const safeSampled = Math.max(1, sampled);
  const meanLuma = sumLuma / safeSampled;
  const variance = Math.max(0, sumSqLuma / safeSampled - meanLuma * meanLuma);
  const lumaStdDev = Math.sqrt(variance);

  const avgRed = sumRed / safeSampled;
  const avgBlue = Math.max(1, sumBlue / safeSampled);
  const warmToCoolRatio = avgRed / avgBlue;

  const leftWarmAvg = leftCount > 0 ? leftWarmSum / leftCount : 0;
  const rightWarmAvg = rightCount > 0 ? rightWarmSum / rightCount : 0;
  const mixedTempVariance = Math.abs(leftWarmAvg - rightWarmAvg);

  return {
    histogram,
    meanLuma,
    lumaStdDev,
    clippedHighlightRatio: clippedCount / safeSampled,
    crushedShadowRatio: crushedCount / safeSampled,
    warmToCoolRatio,
    mixedTempVariance,
  };
}

export interface BacklightMetrics {
  isBacklit: boolean;
  centerMeanLuma: number;
  backgroundMeanLuma: number;
  backlightDelta: number;
  lightingCondition: LightingCondition;
}

/**
 * Compares foreground subject box (or center 35% region) against perimeter background luminance.
 */
export function detectBacklightAndCondition(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  hist: HistogramMetrics,
  subjectBox: NormalizedBox | null = null,
): BacklightMetrics {
  const box: NormalizedBox = subjectBox ?? { x: 0.32, y: 0.25, width: 0.36, height: 0.5 };
  const minX = Math.floor(box.x * width);
  const maxX = Math.ceil((box.x + box.width) * width);
  const minY = Math.floor(box.y * height);
  const maxY = Math.ceil((box.y + box.height) * height);

  let fgSum = 0;
  let fgCount = 0;
  let bgSum = 0;
  let bgCount = 0;

  const step = Math.max(1, Math.floor(Math.min(width, height) / 96));

  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const idx = (y * width + x) * 4;
      const r = rgba[idx] ?? 0;
      const g = rgba[idx + 1] ?? 0;
      const b = rgba[idx + 2] ?? 0;
      const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;

      if (x >= minX && x <= maxX && y >= minY && y <= maxY) {
        fgSum += luma;
        fgCount++;
      } else {
        bgSum += luma;
        bgCount++;
      }
    }
  }

  const centerMeanLuma = fgCount > 0 ? fgSum / fgCount : hist.meanLuma;
  const backgroundMeanLuma = bgCount > 0 ? bgSum / bgCount : hist.meanLuma;
  const backlightDelta = centerMeanLuma - backgroundMeanLuma;
  const isBacklit =
    backlightDelta <= LIGHTING_THRESHOLDS.backlightCenterVsBgDelta && backgroundMeanLuma > 135;

  let lightingCondition: LightingCondition = "soft_diffused";
  if (hist.meanLuma < LIGHTING_THRESHOLDS.lowLightMeanLuma) {
    lightingCondition = "low_light";
  } else if (isBacklit) {
    lightingCondition = "backlight";
  } else if (
    hist.lumaStdDev > LIGHTING_THRESHOLDS.highContrastStdDev &&
    hist.clippedHighlightRatio > LIGHTING_THRESHOLDS.clippedHighlightRatio
  ) {
    lightingCondition = "harsh_noon";
  } else if (hist.mixedTempVariance > LIGHTING_THRESHOLDS.mixedTempVariance) {
    lightingCondition = "mixed_light";
  } else if (hist.warmToCoolRatio >= LIGHTING_THRESHOLDS.warmGoldenHourRatio) {
    lightingCondition = "golden_hour";
  }

  return {
    isBacklit,
    centerMeanLuma,
    backgroundMeanLuma,
    backlightDelta,
    lightingCondition,
  };
}

export interface CompositionMetrics {
  thirdsAlignmentScore: number;
  goldenRatioScore: number;
  headroomRatio: number | null;
  leadRoomRatio: number | null;
  isHorizonLevel: boolean;
}

/**
 * Evaluates rule-of-thirds power point distance, golden ratio, headroom, lead room, and horizon tilt.
 */
export function analyzeCompositionGeometry(
  subjectBox: NormalizedBox | null,
  horizonTiltDeg: number,
  facingDirection: "left" | "right" | "center" = "center",
): CompositionMetrics {
  const isHorizonLevel = Math.abs(horizonTiltDeg) <= COMPOSITION_THRESHOLDS.horizonTiltWarningDeg;

  if (!subjectBox) {
    return {
      thirdsAlignmentScore: 0.65,
      goldenRatioScore: 0.65,
      headroomRatio: null,
      leadRoomRatio: null,
      isHorizonLevel,
    };
  }

  const cx = subjectBox.x + subjectBox.width / 2;
  const eyeY = subjectBox.y + subjectBox.height * 0.28;

  const thirdPoints = [
    [1 / 3, 1 / 3],
    [2 / 3, 1 / 3],
    [1 / 3, 2 / 3],
    [2 / 3, 2 / 3],
  ] as const;

  let minThirdDist = 1;
  for (const [px, py] of thirdPoints) {
    const dist = Math.hypot(cx - px, eyeY - py);
    if (dist < minThirdDist) minThirdDist = dist;
  }

  const goldenPoints = [
    [COMPOSITION_THRESHOLDS.goldenRatio, COMPOSITION_THRESHOLDS.goldenRatio],
    [1 - COMPOSITION_THRESHOLDS.goldenRatio, COMPOSITION_THRESHOLDS.goldenRatio],
    [COMPOSITION_THRESHOLDS.goldenRatio, 1 - COMPOSITION_THRESHOLDS.goldenRatio],
    [1 - COMPOSITION_THRESHOLDS.goldenRatio, 1 - COMPOSITION_THRESHOLDS.goldenRatio],
  ] as const;

  let minGoldenDist = 1;
  for (const [gx, gy] of goldenPoints) {
    const dist = Math.hypot(cx - gx, eyeY - gy);
    if (dist < minGoldenDist) minGoldenDist = dist;
  }

  const thirdsAlignmentScore = Math.max(0, Math.min(1, 1 - minThirdDist * 2.1));
  const goldenRatioScore = Math.max(0, Math.min(1, 1 - minGoldenDist * 2.1));
  const headroomRatio = Math.max(0, Math.min(1, subjectBox.y));

  let leadRoomRatio = Math.max(1 - (subjectBox.x + subjectBox.width), subjectBox.x);
  if (facingDirection === "left") {
    leadRoomRatio = subjectBox.x;
  } else if (facingDirection === "right") {
    leadRoomRatio = 1 - (subjectBox.x + subjectBox.width);
  }

  return {
    thirdsAlignmentScore,
    goldenRatioScore,
    headroomRatio,
    leadRoomRatio,
    isHorizonLevel,
  };
}

/**
 * Generates full ClientTelemetry from an RGBA buffer + optional pose bounding box & gyro tilt.
 */
export function buildClientTelemetry(params: {
  rgba: Uint8ClampedArray;
  width: number;
  height: number;
  subjectBox?: NormalizedBox | null;
  horizonTiltDeg?: number;
  detectedPersonCount?: number;
}): ClientTelemetry {
  const {
    rgba,
    width,
    height,
    subjectBox = null,
    horizonTiltDeg = 0,
    detectedPersonCount = 0,
  } = params;

  const hist = computeLuminanceHistogram(rgba, width, height);
  const back = detectBacklightAndCondition(rgba, width, height, hist, subjectBox);
  const comp = analyzeCompositionGeometry(subjectBox, horizonTiltDeg);

  return {
    meanLuma: hist.meanLuma,
    lumaStdDev: hist.lumaStdDev,
    clippedHighlightRatio: hist.clippedHighlightRatio,
    crushedShadowRatio: hist.crushedShadowRatio,
    warmToCoolRatio: hist.warmToCoolRatio,
    isBacklit: back.isBacklit,
    backlightDelta: back.backlightDelta,
    lightingCondition: back.lightingCondition,
    horizonTiltDeg,
    headroomRatio: comp.headroomRatio,
    leadRoomRatio: comp.leadRoomRatio,
    thirdsAlignmentScore: comp.thirdsAlignmentScore,
    subjectBox,
    detectedPersonCount,
  };
}

function suggestProSettings(telemetry: ClientTelemetry): ProSettings {
  if (telemetry.lightingCondition === "low_light") {
    return {
      iso: "ISO 800",
      aperture: "f/1.8",
      shutter: "1/60s",
      ev: "+0.3 EV",
      focalLength: "35mm",
    };
  }
  if (telemetry.lightingCondition === "harsh_noon") {
    return {
      iso: "ISO 100",
      aperture: "f/4.0",
      shutter: "1/1000s",
      ev: "-0.7 EV",
      focalLength: "50mm",
    };
  }
  if (telemetry.lightingCondition === "backlight") {
    return {
      iso: "ISO 160",
      aperture: "f/2.2",
      shutter: "1/320s",
      ev: "+0.7 EV",
      focalLength: "50mm",
    };
  }
  return {
    iso: "ISO 125",
    aperture: "f/2.4",
    shutter: "1/250s",
    ev: "0.0 EV",
    focalLength: "35mm",
  };
}

/**
 * Pure deterministic on-device coaching engine used in AI-off mode, offline mode,
 * or demo mode when no API key is configured.
 */
export function buildOnDeviceCoaching(
  telemetry: ClientTelemetry,
  profile: UserProfile,
  sceneType: SceneType = "portrait",
  source: "on-device" | "demo" = "on-device",
): CoachingResponse {
  const isPro = profile.skillLevel === "pro";
  const issues: CoachingIssue[] = [];

  // Uncertain frame check (pitch dark or completely blown out)
  if (telemetry.meanLuma < 14 || telemetry.meanLuma > 250) {
    return {
      sceneType: "unknown",
      confidence: 0.35,
      needsReframe: true,
      issues: [
        {
          category: "lighting",
          severity: "critical",
          tip:
            telemetry.meanLuma < 14
              ? "The frame is nearly pitch black, so details cannot be read reliably."
              : "The frame is almost completely overexposed white.",
          action:
            telemetry.meanLuma < 14
              ? "Move toward a window or light source and tap the screen to brighten exposure."
              : "Step out of direct glare and slide exposure down before re-shooting.",
          why: "Sensors need midtone detail between pure black and clipped white to lock focus and read scene geometry.",
        },
      ],
      topAction:
        telemetry.meanLuma < 14
          ? "Move toward a light source and re-frame."
          : "Step out of direct glare and lower exposure.",
      positives: [],
      proSettings: suggestProSettings(telemetry),
      lightingSummary: telemetry.lightingCondition,
      safetyFlags: [],
      source,
      promptVersion: "1.2.0",
    };
  }

  // 1. Lighting checks
  if (telemetry.lightingCondition === "backlight") {
    issues.push({
      category: "lighting",
      severity: "critical",
      tip: isPro
        ? `Strong backlight (${Math.round(telemetry.backlightDelta)} luma delta) is pushing foreground shadows.`
        : "The background is much brighter than your subject, putting the front in shadow.",
      action: "Turn 45° toward the light source or step into open shade facing the bright sky.",
      why: "Rotating so light enters from a 45° side angle balances foreground exposure with the background and adds dimensional wrap.",
    });
  } else if (telemetry.lightingCondition === "harsh_noon") {
    issues.push({
      category: "lighting",
      severity: "critical",
      tip: isPro
        ? `High contrast (${Math.round(telemetry.lumaStdDev)} SD) with ${(telemetry.clippedHighlightRatio * 100).toFixed(0)}% clipped highlights.`
        : "Overhead midday sun is casting sharp shadows and washing out bright spots.",
      action:
        "Step two paces into open shade under an overhang and angle slightly toward open sky.",
      why: "Open shade acts like a giant softbox, eliminating harsh brow shadows and preserving highlight texture.",
    });
  } else if (telemetry.lightingCondition === "low_light") {
    issues.push({
      category: "lighting",
      severity: "important",
      tip: isPro
        ? `Low ambient luminance (${Math.round(telemetry.meanLuma)}/255) increases ISO noise and motion blur risk.`
        : "The scene is quite dim, which can cause soft blur or grain.",
      action:
        "Face the nearest window or warm storefront light and brace your elbows against your ribs.",
      why: "Bracing your arms reduces shutter shake while turning toward ambient light boosts signal-to-noise ratio.",
    });
  } else if (telemetry.lightingCondition === "mixed_light") {
    issues.push({
      category: "lighting",
      severity: "important",
      tip: "Warm indoor bulbs and cool daylight are competing across the two halves of the frame.",
      action: "Step closer to the window or switch off the nearest overhead lamp for clean color.",
      why: "Using one dominant light temperature keeps colors consistent and makes editing effortless.",
    });
  }

  // 2. Horizon check
  if (Math.abs(telemetry.horizonTiltDeg) > COMPOSITION_THRESHOLDS.horizonTiltWarningDeg) {
    const dir = telemetry.horizonTiltDeg > 0 ? "counter-clockwise" : "clockwise";
    issues.push({
      category: "composition",
      severity: "important",
      tip: `Horizon is tilted by ${Math.abs(telemetry.horizonTiltDeg).toFixed(1)}°, creating visual imbalance.`,
      action: `Rotate the camera slightly ${dir} until the horizon bar turns green.`,
      why: "A level horizon anchors the viewer's sense of gravity unless an extreme Dutch tilt is intentional.",
    });
  }

  // 3. Headroom & Rule of Thirds
  if (
    telemetry.headroomRatio !== null &&
    telemetry.headroomRatio > COMPOSITION_THRESHOLDS.idealHeadroomMax
  ) {
    issues.push({
      category: "composition",
      severity: "important",
      tip: isPro
        ? `Excess headroom (${(telemetry.headroomRatio * 100).toFixed(0)}%) pushes the subject below the upper third.`
        : "There is too much empty space above the top of the subject.",
      action: "Tilt the camera slightly downward or step half a pace closer.",
      why: "Keeping headroom between 5% and 16% puts the subject's eyes on the upper rule-of-thirds line for stronger presence.",
    });
  } else if (telemetry.thirdsAlignmentScore < 0.58) {
    issues.push({
      category: "composition",
      severity: "polish",
      tip: "Primary subject sits slightly off the rule-of-thirds power zones.",
      action: "Shift the frame slightly so the focal point rests near a grid intersection.",
      why: "Placing key subjects on thirds intersections creates natural visual tension and breathing room.",
    });
  }

  // 4. Situation-aware Pose / Style DNA polish if room left
  if (issues.length < MAX_COACHING_ISSUES && (sceneType === "portrait" || sceneType === "couple")) {
    issues.push({
      category: "pose",
      severity: "polish",
      tip:
        profile.style === "candid"
          ? "A static straight-on stance can feel posed instead of effortless."
          : "Angling the shoulders slightly adds depth for a cinematic frame.",
      action:
        profile.style === "candid"
          ? "Have the subject shift weight onto the back foot and look slightly past the lens."
          : "Turn shoulders 30° away from the camera and bring the chin slightly forward.",
      why: "Diagonal shoulder lines create depth in a flat 2D photograph and keep posture relaxed.",
    });
  }

  const prioritized = issues.slice(0, MAX_COACHING_ISSUES);
  const positives: string[] = [];

  if (Math.abs(telemetry.horizonTiltDeg) <= COMPOSITION_THRESHOLDS.horizonTiltWarningDeg) {
    positives.push("Horizon line is steady and level.");
  }
  if (telemetry.lightingCondition === "golden_hour") {
    positives.push("Warm directional golden-hour light adds natural cinematic depth.");
  } else if (telemetry.lightingCondition === "soft_diffused") {
    positives.push("Soft diffused lighting preserves highlight and shadow detail cleanly.");
  }
  if (telemetry.thirdsAlignmentScore >= 0.72) {
    positives.push("Subject placement aligns cleanly with rule-of-thirds balance.");
  }
  if (positives.length === 0) {
    positives.push("Exposure midtones are readable enough for quick framing refinements.");
  }

  const topAction =
    prioritized[0]?.action ?? "Hold steady — lighting, horizon, and framing look balanced!";

  return {
    sceneType,
    confidence: Math.max(MIN_CONFIDENCE_THRESHOLD, 0.86),
    needsReframe: false,
    issues: prioritized,
    topAction,
    positives: positives.slice(0, 3),
    proSettings: suggestProSettings(telemetry),
    lightingSummary: telemetry.lightingCondition,
    safetyFlags: [],
    source,
    promptVersion: "1.2.0",
  };
}

/**
 * Generates a fast <=12-word HUD micro-tip from live telemetry.
 */
export function buildOnDeviceRealtimeTip(
  telemetry: ClientTelemetry,
  source: "on-device" | "demo" = "on-device",
): RealtimeTipResponse {
  if (telemetry.meanLuma < 20) {
    return {
      topAction: "Step toward brighter light so the sensor can focus.",
      category: "lighting",
      confidence: 0.45,
      isBalanced: false,
      safetyFlags: [],
      source,
    };
  }
  if (telemetry.lightingCondition === "backlight") {
    return {
      topAction: "Turn 45° toward the bright light to light the front.",
      category: "lighting",
      confidence: 0.88,
      isBalanced: false,
      safetyFlags: [],
      source,
    };
  }
  if (Math.abs(telemetry.horizonTiltDeg) > COMPOSITION_THRESHOLDS.horizonTiltWarningDeg) {
    return {
      topAction:
        telemetry.horizonTiltDeg > 0
          ? "Rotate slightly left to level the horizon bar."
          : "Rotate slightly right to level the horizon bar.",
      category: "composition",
      confidence: 0.92,
      isBalanced: false,
      safetyFlags: [],
      source,
    };
  }
  if (
    telemetry.headroomRatio !== null &&
    telemetry.headroomRatio > COMPOSITION_THRESHOLDS.idealHeadroomMax
  ) {
    return {
      topAction: "Tilt down slightly to trim extra space above the head.",
      category: "composition",
      confidence: 0.85,
      isBalanced: false,
      safetyFlags: [],
      source,
    };
  }
  if (telemetry.lightingCondition === "harsh_noon") {
    return {
      topAction: "Step two paces into open shade for softer shadows.",
      category: "lighting",
      confidence: 0.86,
      isBalanced: false,
      safetyFlags: [],
      source,
    };
  }

  return {
    topAction: "Hold steady — light and framing look locked in.",
    category: "composition",
    confidence: 0.9,
    isBalanced: true,
    safetyFlags: [],
    source,
  };
}

/**
 * Objective technical scoring (0–100) for Before/After comparisons (never personal appearance).
 */
export function computeObjectiveTechnicalScore(t: ClientTelemetry): number {
  let score = 78;

  if (t.lightingCondition === "golden_hour" || t.lightingCondition === "soft_diffused") {
    score += 10;
  } else if (t.lightingCondition === "backlight" || t.lightingCondition === "harsh_noon") {
    score -= 14;
  } else if (t.lightingCondition === "low_light") {
    score -= 10;
  } else if (t.lightingCondition === "mixed_light") {
    score -= 7;
  }

  if (Math.abs(t.horizonTiltDeg) <= COMPOSITION_THRESHOLDS.horizonTiltWarningDeg) {
    score += 5;
  } else {
    score -= Math.min(12, Math.round(Math.abs(t.horizonTiltDeg) * 1.5));
  }

  score += Math.round((t.thirdsAlignmentScore - 0.5) * 14);

  if (t.headroomRatio !== null) {
    if (
      t.headroomRatio >= COMPOSITION_THRESHOLDS.idealHeadroomMin &&
      t.headroomRatio <= COMPOSITION_THRESHOLDS.idealHeadroomMax
    ) {
      score += 5;
    } else if (t.headroomRatio > COMPOSITION_THRESHOLDS.idealHeadroomMax) {
      score -= 8;
    }
  }

  return Math.max(25, Math.min(98, score));
}

export function buildOnDeviceBeforeAfter(
  before: ClientTelemetry,
  after: ClientTelemetry,
  source: "on-device" | "demo" = "on-device",
): BeforeAfterResponse {
  const scoreBefore = computeObjectiveTechnicalScore(before);
  const scoreAfter = computeObjectiveTechnicalScore(after);

  const deltas: BeforeAfterResponse["deltas"] = [];

  const lightImproved =
    (before.isBacklit && !after.isBacklit) ||
    ((before.lightingCondition === "harsh_noon" || before.lightingCondition === "low_light") &&
      (after.lightingCondition === "soft_diffused" || after.lightingCondition === "golden_hour")) ||
    after.clippedHighlightRatio < before.clippedHighlightRatio - 0.04;

  deltas.push({
    axis: "lighting",
    status: lightImproved ? "improved" : after.isBacklit ? "needs_attention" : "unchanged",
    detail: lightImproved
      ? "Foreground illumination and highlight control improved noticeably in the retake."
      : after.isBacklit
        ? "Background is still brighter than the subject; try turning 45° toward the window."
        : "Lighting consistency held steady across both shots.",
  });

  const horizonImproved = Math.abs(after.horizonTiltDeg) < Math.abs(before.horizonTiltDeg) - 1.0;
  deltas.push({
    axis: "horizon",
    status: horizonImproved
      ? "improved"
      : Math.abs(after.horizonTiltDeg) > COMPOSITION_THRESHOLDS.horizonTiltWarningDeg
        ? "needs_attention"
        : "unchanged",
    detail: horizonImproved
      ? `Horizon tilt reduced from ${Math.abs(before.horizonTiltDeg).toFixed(1)}° to ${Math.abs(after.horizonTiltDeg).toFixed(1)}°.`
      : Math.abs(after.horizonTiltDeg) <= COMPOSITION_THRESHOLDS.horizonTiltWarningDeg
        ? "Horizon remains cleanly leveled."
        : `Horizon is tilted ${Math.abs(after.horizonTiltDeg).toFixed(1)}°; rotate slightly to level.`,
  });

  const framingImproved =
    after.thirdsAlignmentScore > before.thirdsAlignmentScore + 0.06 ||
    (before.headroomRatio !== null &&
      after.headroomRatio !== null &&
      before.headroomRatio > COMPOSITION_THRESHOLDS.idealHeadroomMax &&
      after.headroomRatio <= COMPOSITION_THRESHOLDS.idealHeadroomMax);

  deltas.push({
    axis: "framing",
    status: framingImproved ? "improved" : "unchanged",
    detail: framingImproved
      ? "Subject placement and headroom moved closer to ideal rule-of-thirds balance."
      : "Framing alignment remained consistent with the initial composition.",
  });

  const improvedCount = deltas.filter((d) => d.status === "improved").length;

  return {
    objectiveScoreBefore: scoreBefore,
    objectiveScoreAfter: scoreAfter,
    improvedSummary:
      scoreAfter > scoreBefore
        ? `Technical craft jumped +${scoreAfter - scoreBefore} pts across ${improvedCount || 1} key framing & lighting dimensions.`
        : "Exposure and composition stayed steady; try one small angle tweak for even cleaner separation.",
    deltas,
    unchangedStrengths: [
      "Subject stays clearly separated from the background plane.",
      "Sharp primary focal plane preserved without motion blur.",
    ],
    nextMicroTweak: after.isBacklit
      ? "Turn 20° further toward the light to add a soft catchlight."
      : "Wait one beat for natural expression or subtle movement before pressing the shutter.",
    safetyFlags: [],
    source,
  };
}
