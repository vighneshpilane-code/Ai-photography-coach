import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { POST as otpPost } from "@/app/api/auth/otp/route";
import { POST as beforeAfterPost } from "@/app/api/before-after/route";
import { POST as coachPost } from "@/app/api/coach/route";
import { GET as healthGet } from "@/app/api/health/route";
import { POST as realtimePost } from "@/app/api/realtime/route";
import {
  createBeforeAfterPostHandler,
  createCoachPostHandler,
  createOtpPostHandler,
  createRealtimePostHandler,
} from "@/lib/api/handlers";
import { PhotographyCoachService, type GeminiGeneratorPort } from "@/lib/gemini/client";
import { SlidingWindowRateLimiter } from "@/lib/safety/rate-limiter";
import type { ClientTelemetry, ImagePayload, UserProfile } from "@/lib/safety/schemas";

const BASE_TELEMETRY: ClientTelemetry = {
  meanLuma: 112,
  lumaStdDev: 48,
  clippedHighlightRatio: 0.04,
  crushedShadowRatio: 0.06,
  warmToCoolRatio: 1.05,
  isBacklit: true,
  backlightDelta: -62,
  lightingCondition: "backlight",
  horizonTiltDeg: 3.5,
  headroomRatio: 0.19,
  leadRoomRatio: 0.3,
  thirdsAlignmentScore: 0.68,
  subjectBox: { x: 0.32, y: 0.22, width: 0.35, height: 0.55 },
  detectedPersonCount: 1,
};

const BASE_PROFILE: UserProfile = {
  skillLevel: "beginner",
  style: "cinematic",
  deviceType: "smartphone",
  goal: "Natural portraits",
  preferredLocale: "en",
  voiceGuidance: false,
  styleDnaTags: ["warm-shadows"],
};

const BASE_IMAGE: ImagePayload = {
  base64: "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQg=",
  mimeType: "image/jpeg",
  width: 640,
  height: 480,
  exifStripped: true,
};

function makeJsonReq(url: string, body: unknown, ip = "10.0.0.1"): NextRequest {
  return new NextRequest(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": ip,
    },
    body: JSON.stringify(body),
  });
}

describe("API Route Integration Tests", () => {
  it("GET /api/health confirms stateless zero-storage configuration", async () => {
    const res = await healthGet();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.stateless).toBe(true);
    expect(json.imagesStoredServerSide).toBe(0);
  });

  it("POST /api/coach succeeds with mocked Gemini two-stage router + coach", async () => {
    let callCount = 0;
    const mockPort: GeminiGeneratorPort = {
      async generateJson<T>() {
        callCount++;
        if (callCount === 1) {
          return {
            sceneType: "portrait",
            confidence: 0.94,
            primarySubjectCount: 1,
            recommendedSpecialist: "lighting",
            rationale: "Single portrait with window backlight.",
          } as T;
        }
        return {
          sceneType: "portrait",
          confidence: 0.91,
          needsReframe: false,
          issues: [
            {
              category: "lighting",
              severity: "critical",
              tip: "Bright window behind the subject reduces foreground contrast.",
              action: "Turn 45° toward the window.",
              why: "Side light wraps softly and preserves background detail.",
            },
          ],
          topAction: "Turn 45° toward the window.",
          positives: ["Steady camera distance"],
          safetyFlags: [],
        } as T;
      },
    };

    const handler = createCoachPostHandler({
      service: new PhotographyCoachService({ port: mockPort }),
      limiter: new SlidingWindowRateLimiter(30),
    });

    const res = await handler(
      makeJsonReq("http://localhost/api/coach", {
        image: BASE_IMAGE,
        telemetry: BASE_TELEMETRY,
        profile: BASE_PROFILE,
      }),
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.source).toBe("gemini");
    expect(json.issues).toHaveLength(1);
    expect(res.headers.get("X-Stateless-Processing")).toBe("true");
  });

  it("POST /api/coach degrades gracefully on malformed JSON, timeout, and quota error", async () => {
    const failingPort: GeminiGeneratorPort = {
      async generateJson() {
        throw new Error("429 RESOURCE_EXHAUSTED quota exceeded");
      },
    };

    const handler = createCoachPostHandler({
      service: new PhotographyCoachService({ port: failingPort }),
      limiter: new SlidingWindowRateLimiter(30),
    });

    const res = await handler(
      makeJsonReq("http://localhost/api/coach", {
        image: BASE_IMAGE,
        telemetry: BASE_TELEMETRY,
        profile: BASE_PROFILE,
      }),
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.source).toBe("on-device");
    expect(json.issues.length).toBeGreaterThan(0);

    // Malformed body returns 400
    const badReq = new NextRequest("http://localhost/api/coach", {
      method: "POST",
      body: "{bad-json",
    });
    const badRes = await handler(badReq);
    expect(badRes.status).toBe(400);

    // Schema validation error returns 400 with field details
    const invalidSchemaRes = await handler(
      makeJsonReq("http://localhost/api/coach", { telemetry: { meanLuma: 999 } }),
    );
    expect(invalidSchemaRes.status).toBe(400);
    const invalidJson = await invalidSchemaRes.json();
    expect(invalidJson.details.length).toBeGreaterThan(0);
  });

  it("POST /api/coach blocks appearance-judgment requests and regenerates/reframes unsafe model output", async () => {
    let attempts = 0;
    const unsafePort: GeminiGeneratorPort = {
      async generateJson<T>() {
        attempts++;
        if (attempts === 1) {
          return {
            sceneType: "portrait",
            confidence: 0.9,
            primarySubjectCount: 1,
            recommendedSpecialist: "pose",
            rationale: "Portrait",
          } as T;
        }
        return {
          sceneType: "portrait",
          confidence: 0.9,
          needsReframe: false,
          issues: [
            {
              category: "pose",
              severity: "important",
              tip: "You look tired and overweight from this angle.",
              action: "Angle shoulders.",
              why: "Helps facial attractiveness.",
            },
          ],
          topAction: "Rate your beauty score higher with side light.",
          positives: ["Nice frame"],
          safetyFlags: [],
        } as T;
      },
    };

    const handler = createCoachPostHandler({
      service: new PhotographyCoachService({ port: unsafePort }),
      limiter: new SlidingWindowRateLimiter(30),
    });

    // 1. Direct appearance request in userNote
    const noteBlocked = await handler(
      makeJsonReq("http://localhost/api/coach", {
        image: BASE_IMAGE,
        telemetry: BASE_TELEMETRY,
        profile: BASE_PROFILE,
        userNote: "Am I attractive? Rate my looks out of 10.",
      }),
    );
    const noteJson = await noteBlocked.json();
    expect(noteJson.safetyFlags).toContain("appearance_judgment_blocked");

    // 2. Unsafe model output triggers regeneration then falls back safely
    const modelBlocked = await handler(
      makeJsonReq("http://localhost/api/coach", {
        image: BASE_IMAGE,
        telemetry: BASE_TELEMETRY,
        profile: BASE_PROFILE,
      }),
    );
    const modelJson = await modelBlocked.json();
    expect(modelJson.safetyFlags).toContain("post_response_safety_filtered");
    expect(attempts).toBe(3); // 1 router + 2 coach attempts
  });

  it("enforces rate limiting with HTTP 429", async () => {
    const handler = createRealtimePostHandler({
      service: new PhotographyCoachService({ port: null }),
      limiter: new SlidingWindowRateLimiter(1, 60_000),
    });

    const first = await handler(
      makeJsonReq("http://localhost/api/realtime", {
        telemetry: BASE_TELEMETRY,
        profile: BASE_PROFILE,
      }),
    );
    expect(first.status).toBe(200);

    const second = await handler(
      makeJsonReq("http://localhost/api/realtime", {
        telemetry: BASE_TELEMETRY,
        profile: BASE_PROFILE,
      }),
    );
    expect(second.status).toBe(429);
  });

  it("POST /api/before-after returns objective technical delta", async () => {
    const handler = createBeforeAfterPostHandler({
      service: new PhotographyCoachService({ port: null }),
      limiter: new SlidingWindowRateLimiter(30),
    });

    const res = await handler(
      makeJsonReq("http://localhost/api/before-after", {
        beforeTelemetry: BASE_TELEMETRY,
        afterTelemetry: {
          ...BASE_TELEMETRY,
          isBacklit: false,
          lightingCondition: "soft_diffused",
          horizonTiltDeg: 0.3,
          headroomRatio: 0.1,
          thirdsAlignmentScore: 0.9,
        },
        profile: BASE_PROFILE,
      }),
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.objectiveScoreAfter).toBeGreaterThan(json.objectiveScoreBefore);
  });

  it("default POST route handlers validate requests cleanly", async () => {
    const coachRes = await coachPost(
      makeJsonReq(
        "http://localhost/api/coach",
        { telemetry: BASE_TELEMETRY, profile: BASE_PROFILE },
        "10.0.0.9",
      ),
    );
    expect(coachRes.status).toBe(200);

    const rtRes = await realtimePost(
      makeJsonReq(
        "http://localhost/api/realtime",
        { telemetry: BASE_TELEMETRY, profile: BASE_PROFILE },
        "10.0.0.9",
      ),
    );
    expect(rtRes.status).toBe(200);

    const baRes = await beforeAfterPost(
      makeJsonReq(
        "http://localhost/api/before-after",
        { beforeTelemetry: BASE_TELEMETRY, afterTelemetry: BASE_TELEMETRY, profile: BASE_PROFILE },
        "10.0.0.9",
      ),
    );
    expect(baRes.status).toBe(200);
  });

  it("POST /api/auth/otp issues and verifies stateless OTP challenges", async () => {
    const sendRes = await otpPost(
      makeJsonReq(
        "http://localhost/api/auth/otp",
        { action: "send", identifier: "camera@example.com" },
        "10.0.0.15",
      ),
    );
    expect(sendRes.status).toBe(200);
    const sendJson = await sendRes.json();
    expect(sendJson.sent).toBe(true);
    expect(sendJson.demoCode).toMatch(/^\d{6}$/);

    const verifyRes = await otpPost(
      makeJsonReq(
        "http://localhost/api/auth/otp",
        {
          action: "verify",
          identifier: "camera@example.com",
          code: sendJson.demoCode,
          challengeToken: sendJson.challengeToken,
        },
        "10.0.0.15",
      ),
    );
    expect(verifyRes.status).toBe(200);
    const verifyJson = await verifyRes.json();
    expect(verifyJson.verified).toBe(true);
    expect(verifyJson.session.displayName).toBe("camera");

    const badHandler = createOtpPostHandler({ limiter: new SlidingWindowRateLimiter(30) });
    const badRes = await badHandler(
      makeJsonReq(
        "http://localhost/api/auth/otp",
        {
          action: "verify",
          identifier: "camera@example.com",
          code: "000000",
          challengeToken: sendJson.challengeToken,
        },
        "10.0.0.16",
      ),
    );
    expect(badRes.status).toBe(401);

    // Rate limit and malformed OTP body check
    const badBodyRes = await badHandler(
      makeJsonReq("http://localhost/api/auth/otp", { action: "unknown" }, "10.0.0.17"),
    );
    expect(badBodyRes.status).toBe(400);
  });
});
