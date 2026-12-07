import crypto from "node:crypto";
import { z } from "zod";
export {
  clearAuthSession,
  deriveDisplayName,
  loadAuthSession,
  saveAuthSession,
  type AuthSession,
} from "./client-session";

export const OtpSendSchema = z.object({
  action: z.literal("send"),
  identifier: z.string().trim().min(3).max(120),
});

export const OtpVerifySchema = z.object({
  action: z.literal("verify"),
  identifier: z.string().trim().min(3).max(120),
  code: z.string().regex(/^\d{6}$/, "OTP must be 6 digits"),
  challengeToken: z.string().min(10),
});

export const OtpRequestSchema = z.discriminatedUnion("action", [OtpSendSchema, OtpVerifySchema]);

const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes

function getEphemeralSecret(): string {
  return (
    process.env.OTP_HMAC_SECRET ||
    process.env.GEMINI_API_KEY ||
    "photocoach-stateless-otp-dev-key"
  );
}

/**
 * Generates a 6-digit OTP and a stateless HMAC-signed challenge token so the
 * server verifies OTPs in memory with zero database or PII storage.
 */
export function createStatelessOtpChallenge(
  identifier: string,
  now: number = Date.now(),
  fixedCode?: string,
): { code: string; challengeToken: string; expiresAt: number } {
  const normalized = identifier.trim().toLowerCase();
  const code = fixedCode ?? String(crypto.randomInt(100000, 999999));
  const expiresAt = now + OTP_TTL_MS;
  const payload = `${normalized}|${code}|${expiresAt}`;
  const sig = crypto.createHmac("sha256", getEphemeralSecret()).update(payload).digest("hex");
  const challengeToken = Buffer.from(`${expiresAt}.${sig}`).toString("base64url");
  return { code, challengeToken, expiresAt };
}

/**
 * Verifies a 6-digit OTP against the stateless HMAC challenge token.
 */
export function verifyStatelessOtpChallenge(params: {
  identifier: string;
  code: string;
  challengeToken: string;
  now?: number;
}): { valid: boolean; reason?: "expired" | "mismatch" | "malformed" } {
  const { identifier, code, challengeToken, now = Date.now() } = params;
  const normalized = identifier.trim().toLowerCase();

  let decoded = "";
  try {
    decoded = Buffer.from(challengeToken, "base64url").toString("utf8");
  } catch {
    return { valid: false, reason: "malformed" };
  }

  const dotIdx = decoded.indexOf(".");
  if (dotIdx <= 0) {
    return { valid: false, reason: "malformed" };
  }

  const expiresAt = Number(decoded.slice(0, dotIdx));
  const providedSig = decoded.slice(dotIdx + 1);
  if (!Number.isFinite(expiresAt) || !providedSig) {
    return { valid: false, reason: "malformed" };
  }

  if (now > expiresAt) {
    return { valid: false, reason: "expired" };
  }

  const expectedPayload = `${normalized}|${code}|${expiresAt}`;
  const expectedSig = crypto
    .createHmac("sha256", getEphemeralSecret())
    .update(expectedPayload)
    .digest("hex");

  const a = Buffer.from(providedSig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false, reason: "mismatch" };
  }

  return { valid: true };
}
