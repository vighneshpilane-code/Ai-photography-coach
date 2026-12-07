import { describe, expect, it } from "vitest";
import {
  clearAuthSession,
  createStatelessOtpChallenge,
  deriveDisplayName,
  loadAuthSession,
  saveAuthSession,
  verifyStatelessOtpChallenge,
} from "./otp-session";

describe("otp-session", () => {
  it("creates and verifies stateless HMAC OTP challenges and rejects invalid/expired tokens", () => {
    const now = 1_700_000_000_000;
    const challenge = createStatelessOtpChallenge("Alice@Example.com", now, "482910");
    expect(challenge.code).toBe("482910");

    expect(
      verifyStatelessOtpChallenge({
        identifier: "alice@example.com",
        code: "482910",
        challengeToken: challenge.challengeToken,
        now: now + 10_000,
      }),
    ).toEqual({ valid: true });

    expect(
      verifyStatelessOtpChallenge({
        identifier: "alice@example.com",
        code: "000000",
        challengeToken: challenge.challengeToken,
        now: now + 10_000,
      }),
    ).toEqual({ valid: false, reason: "mismatch" });

    expect(
      verifyStatelessOtpChallenge({
        identifier: "alice@example.com",
        code: "482910",
        challengeToken: challenge.challengeToken,
        now: now + 10 * 60 * 1000,
      }),
    ).toEqual({ valid: false, reason: "expired" });

    expect(
      verifyStatelessOtpChallenge({
        identifier: "alice@example.com",
        code: "482910",
        challengeToken: "bad-token",
        now,
      }),
    ).toEqual({ valid: false, reason: "malformed" });

    expect(
      verifyStatelessOtpChallenge({
        identifier: "alice@example.com",
        code: "482910",
        challengeToken: Buffer.from("not-a-number.sig").toString("base64url"),
        now,
      }),
    ).toEqual({ valid: false, reason: "malformed" });
  });

  it("derives display names and manages local auth session cleanly", () => {
    expect(deriveDisplayName("maya@studio.dev")).toBe("maya");
    expect(deriveDisplayName("+919876543210")).toContain("3210");
    expect(deriveDisplayName("abc")).toBe("abc");

    clearAuthSession();
    expect(loadAuthSession()).toBeNull();

    saveAuthSession({
      identifier: "maya@studio.dev",
      displayName: "maya",
      authenticatedAt: "2026-12-08T00:00:00Z",
      mode: "otp",
    });
    expect(loadAuthSession()?.displayName).toBe("maya");

    clearAuthSession();
    expect(loadAuthSession()).toBeNull();
  });
});
