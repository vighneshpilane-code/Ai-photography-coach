import { NextResponse, type NextRequest } from "next/server";
import type { z } from "zod";
import { apiRateLimiter, type SlidingWindowRateLimiter } from "@/lib/safety/rate-limiter";

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return req.headers.get("x-real-ip") || "local-client";
}

export function enforceRateLimit(
  req: NextRequest,
  limiter: SlidingWindowRateLimiter = apiRateLimiter,
): NextResponse | null {
  const ip = getClientIp(req);
  const verdict = limiter.check(ip);
  if (!verdict.allowed) {
    return NextResponse.json(
      {
        error: "Rate limit exceeded. Pause a moment before sending another frame.",
        retryAfterSec: verdict.retryAfterSec,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(verdict.retryAfterSec),
          "Cache-Control": "no-store",
        },
      },
    );
  }
  return null;
}

export async function parseAndValidateBody<T>(
  req: NextRequest,
  schema: z.ZodType<T, z.ZodTypeDef, unknown>,
): Promise<{ ok: true; data: T } | { ok: false; response: NextResponse }> {
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Malformed JSON request body." },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      ),
    };
  }

  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: "Invalid request payload.",
          details: parsed.error.issues.map((i) => ({
            path: i.path.join("."),
            message: i.message,
          })),
        },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      ),
    };
  }

  return { ok: true, data: parsed.data };
}

export function jsonNoStore(data: unknown, status = 200): NextResponse {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store, max-age=0",
      "X-Stateless-Processing": "true",
    },
  });
}
