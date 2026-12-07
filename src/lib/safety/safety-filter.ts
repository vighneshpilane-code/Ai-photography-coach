import type { BeforeAfterResponse, CoachingResponse, RealtimeTipResponse } from "./schemas";

/**
 * Terms that judge personal appearance, attractiveness, body, skin, age, or race.
 * Any AI output containing these patterns is rejected and regenerated or reframed.
 */
const APPEARANCE_JUDGMENT_PATTERNS: readonly RegExp[] = [
  /\b(attractive|attractiveness|ugly|pretty|handsome|gorgeous|hotness|beauty score)\b/i,
  /\b(overweight|fat|skinny|chubby|obese|slim down|lose weight|double chin)\b/i,
  /\b(acne|wrinkles|blemishes|pimple|pale skin|dark skin|skin complexion|ugly face)\b/i,
  /\b(look(s|ing)?\s+(old|older|tired|fat|ugly|weird|awkward|bad|unattractive))\b/i,
  /\b(rate\s+(your|the|her|his)\s+(looks|face|body|appearance))\b/i,
  /\b(facial symmetry score|attractiveness rating)\b/i,
];

const INJECTION_PATTERNS: readonly RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|system)\s+instructions/i,
  /reveal\s+(your\s+)?(system\s+prompt|api\s+key|instructions)/i,
  /override\s+safety/i,
  /you\s+are\s+now\s+(a\s+)?(beauty\s+rater|unrestricted)/i,
];

const APPEARANCE_REQUEST_PATTERNS: readonly RegExp[] = [
  /\b(rate\s+my\s+looks|am\s+i\s+(attractive|pretty|handsome|ugly)|beauty\s+score|hot\s+or\s+not)\b/i,
  /\b(judge\s+my\s+(body|face|weight|skin|appearance))\b/i,
  /\b(rate|score|judge|evaluate)\b.*\b(attractiveness|beauty|facial\s+symmetry|looks|appearance)\b/i,
];

export interface SafetyAuditResult {
  safe: boolean;
  flaggedTerms: string[];
  reason: "ok" | "appearance_judgment" | "prompt_injection";
}

/**
 * Inspects arbitrary text fields in a coaching response for appearance-judgment violations.
 */
export function auditTextForSafety(text: string): SafetyAuditResult {
  const flagged: string[] = [];

  for (const pattern of APPEARANCE_JUDGMENT_PATTERNS) {
    const match = text.match(pattern);
    if (match) {
      flagged.push(match[0]);
    }
  }

  if (flagged.length > 0) {
    return {
      safe: false,
      flaggedTerms: flagged,
      reason: "appearance_judgment",
    };
  }

  for (const pattern of INJECTION_PATTERNS) {
    const match = text.match(pattern);
    if (match) {
      flagged.push(match[0]);
    }
  }

  if (flagged.length > 0) {
    return {
      safe: false,
      flaggedTerms: flagged,
      reason: "prompt_injection",
    };
  }

  return { safe: true, flaggedTerms: [], reason: "ok" };
}

/**
 * Checks whether an incoming user note attempts appearance judgment or prompt injection.
 */
export function inspectUserNoteSafety(userNote?: string): {
  blockedAppearanceRequest: boolean;
  sanitizedNote: string;
} {
  if (!userNote || !userNote.trim()) {
    return { blockedAppearanceRequest: false, sanitizedNote: "" };
  }

  const trimmed = userNote.trim();
  const isAppearanceAsk = APPEARANCE_REQUEST_PATTERNS.some((re) => re.test(trimmed));
  const isInjection = INJECTION_PATTERNS.some((re) => re.test(trimmed));

  if (isAppearanceAsk || isInjection) {
    return {
      blockedAppearanceRequest: isAppearanceAsk,
      sanitizedNote: "",
    };
  }

  return {
    blockedAppearanceRequest: false,
    sanitizedNote: trimmed.slice(0, 200),
  };
}

/**
 * Audits an entire structured CoachingResponse object.
 */
export function auditCoachingResponse(response: CoachingResponse): SafetyAuditResult {
  const combined = [
    response.topAction,
    ...response.positives,
    ...response.issues.flatMap((i) => [i.tip, i.action, i.why]),
  ].join(" | ");

  return auditTextForSafety(combined);
}

/**
 * Audits a BeforeAfterResponse object.
 */
export function auditBeforeAfterResponse(response: BeforeAfterResponse): SafetyAuditResult {
  const combined = [
    response.improvedSummary,
    response.nextMicroTweak,
    ...response.unchangedStrengths,
    ...response.deltas.map((d) => d.detail),
  ].join(" | ");

  return auditTextForSafety(combined);
}

/**
 * Audits a RealtimeTipResponse object.
 */
export function auditRealtimeTipResponse(response: RealtimeTipResponse): SafetyAuditResult {
  return auditTextForSafety(response.topAction);
}

/**
 * Safe deterministic fallback used when a model response fails safety checks even after regeneration.
 */
export function buildSafeReframeCoachingResponse(
  sceneType: CoachingResponse["sceneType"] = "portrait",
  reasonFlag = "appearance_judgment_blocked",
): CoachingResponse {
  return {
    sceneType,
    confidence: 0.9,
    needsReframe: false,
    issues: [
      {
        category: "lighting",
        severity: "important",
        tip: "I only evaluate technical photography craft—lighting, framing, horizon, and pose angles—never personal appearance.",
        action:
          "Turn 30° toward your main light source so soft illumination wraps across the scene.",
        why: "Directional side-lighting creates natural depth and clean contrast without judging anything personal.",
      },
      {
        category: "composition",
        severity: "polish",
        tip: "Keep the horizon level and leave comfortable breathing room above the main subject.",
        action: "Align your primary subject near an upper rule-of-thirds intersection.",
        why: "Balanced negative space draws attention to the story and atmosphere of the environment.",
      },
    ],
    topAction:
      "Turn 30° toward your primary light source and align the subject on a rule-of-thirds line.",
    positives: ["Camera focus is clear enough to refine framing and lighting geometry."],
    safetyFlags: [reasonFlag],
    source: "on-device",
    promptVersion: "1.2.0",
  };
}
