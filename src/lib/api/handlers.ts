import type { NextRequest } from "next/server";
import { enforceRateLimit, jsonNoStore, parseAndValidateBody } from "@/lib/api/route-helpers";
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
