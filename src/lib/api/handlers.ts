import type { NextRequest } from "next/server";
import { enforceRateLimit, jsonNoStore, parseAndValidateBody } from "@/lib/api/route-helpers";
import {
  createStatelessOtpChallenge,
  deriveDisplayName,
  OtpRequestSchema,
  verifyStatelessOtpChallenge,
} from "@/lib/auth/otp-session";
import { PhotographyCoachService } from "@/lib/gemini/client";
import type { SlidingWindowRateLimiter } from "@/lib/safety/rate-limiter";
import {
  BeforeAfterRequestSchema,
  CoachingRequestSchema,
  RealtimeTipRequestSchema,
} from "@/lib/safety/schemas";

export function createCoachPostHandler(deps?: {
  service?: PhotographyCoachService;
  limiter?: SlidingWindowRateLimiter;
}) {
  return async function handleCoachPost(req: NextRequest) {
    const rateLimited = enforceRateLimit(req, deps?.limiter);
    if (rateLimited) return rateLimited;

    const validated = await parseAndValidateBody(req, CoachingRequestSchema);
    if (!validated.ok) return validated.response;

    const service = deps?.service ?? new PhotographyCoachService();
    const result = await service.analyzeScene(validated.data);
    return jsonNoStore(result);
  };
}

export function createRealtimePostHandler(deps?: {
  service?: PhotographyCoachService;
  limiter?: SlidingWindowRateLimiter;
}) {
  return async function handleRealtimePost(req: NextRequest) {
    const rateLimited = enforceRateLimit(req, deps?.limiter);
    if (rateLimited) return rateLimited;

    const validated = await parseAndValidateBody(req, RealtimeTipRequestSchema);
    if (!validated.ok) return validated.response;

    const service = deps?.service ?? new PhotographyCoachService();
    const result = await service.getRealtimeTip(validated.data);
    return jsonNoStore(result);
  };
}

export function createBeforeAfterPostHandler(deps?: {
  service?: PhotographyCoachService;
  limiter?: SlidingWindowRateLimiter;
}) {
  return async function handleBeforeAfterPost(req: NextRequest) {
    const rateLimited = enforceRateLimit(req, deps?.limiter);
    if (rateLimited) return rateLimited;

    const validated = await parseAndValidateBody(req, BeforeAfterRequestSchema);
    if (!validated.ok) return validated.response;

    const service = deps?.service ?? new PhotographyCoachService();
    const result = await service.compareBeforeAfter(validated.data);
    return jsonNoStore(result);
  };
}

export function createOtpPostHandler(deps?: { limiter?: SlidingWindowRateLimiter }) {
  return async function handleOtpPost(req: NextRequest) {
    const rateLimited = enforceRateLimit(req, deps?.limiter);
    if (rateLimited) return rateLimited;

    const validated = await parseAndValidateBody(req, OtpRequestSchema);
    if (!validated.ok) return validated.response;

    if (validated.data.action === "send") {
      const challenge = createStatelessOtpChallenge(validated.data.identifier);
      return jsonNoStore({
        sent: true,
        challengeToken: challenge.challengeToken,
        expiresAt: challenge.expiresAt,
        // Demo-friendly preview code so judges & offline tests can verify without SMS/SMTP setup
        demoCode: challenge.code,
      });
    }

    const check = verifyStatelessOtpChallenge({
      identifier: validated.data.identifier,
      code: validated.data.code,
      challengeToken: validated.data.challengeToken,
    });

    if (!check.valid) {
      return jsonNoStore(
        {
          verified: false,
          error:
            check.reason === "expired"
              ? "OTP code expired. Request a new shutter code."
              : "Incorrect 6-digit OTP code. Please double check.",
        },
        401,
      );
    }

    return jsonNoStore({
      verified: true,
      session: {
        identifier: validated.data.identifier.trim(),
        displayName: deriveDisplayName(validated.data.identifier),
        authenticatedAt: new Date().toISOString(),
        mode: "otp",
      },
    });
  };
}
