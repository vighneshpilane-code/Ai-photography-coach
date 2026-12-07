"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Aperture,
  ArrowRight,
  Camera,
  CheckCircle2,
  KeyRound,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { deriveDisplayName, saveAuthSession, type AuthSession } from "@/lib/auth/client-session";
import { CINEMATIC_BLUR_DATA_URL } from "@/lib/images/blur-placeholder";
import { DURATIONS, SPRINGS, VARIANTS } from "@/lib/motion/tokens";

type LoginStage = "identifier" | "otp" | "unlocked";

interface CameraOtpLoginProps {
  compact?: boolean;
  redirectOnSuccess?: string | null;
  onSuccess?: (session: AuthSession) => void;
}

const BLADE_ANGLES = [0, 60, 120, 180, 240, 300] as const;

export function CameraOtpLogin({
  compact = false,
  redirectOnSuccess = "/app",
  onSuccess,
}: CameraOtpLoginProps) {
  const router = useRouter();
  const [stage, setStage] = useState<LoginStage>("identifier");
  const [identifier, setIdentifier] = useState("");
  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [challengeToken, setChallengeToken] = useState("");
  const [demoCode, setDemoCode] = useState("");
  const [resendTimer, setResendTimer] = useState(0);
  const [shutterFlash, setShutterFlash] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [session, setSession] = useState<AuthSession | null>(null);

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const filledCount = digits.filter((d) => /^\d$/.test(d)).length;

  useEffect(() => {
    if (resendTimer <= 0) return;
    const id = setTimeout(() => setResendTimer((t) => Math.max(0, t - 1)), 1000);
    return () => clearTimeout(id);
  }, [resendTimer]);

  const triggerShutterFlash = () => {
    setShutterFlash(true);
    setTimeout(() => setShutterFlash(false), 320);
  };

  const handleSendOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = identifier.trim();
    if (trimmed.length < 3) {
      setErrorMsg("Enter a valid email address or mobile number.");
      return;
    }

    setBusy(true);
    setErrorMsg(null);
    triggerShutterFlash();

    try {
      const res = await fetch("/api/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "send", identifier: trimmed }),
      });

      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        throw new Error(err.error || "Unable to send verification code.");
      }

      const data = (await res.json()) as {
        challengeToken: string;
        demoCode: string;
      };
      setChallengeToken(data.challengeToken);
      setDemoCode(data.demoCode);
      setDigits(["", "", "", "", "", ""]);
      setResendTimer(30);
      setStage("otp");
      setTimeout(() => inputRefs.current[0]?.focus(), 80);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not send OTP.");
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (codeOverride?: string) => {
    const code = codeOverride ?? digits.join("");
    if (!/^\d{6}$/.test(code)) {
      setErrorMsg("Enter all 6 digits from your shutter OTP.");
      return;
    }

    setBusy(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "verify",
          identifier: identifier.trim(),
          code,
          challengeToken,
        }),
      });

      const data = (await res.json()) as {
        verified?: boolean;
        error?: string;
        session?: AuthSession;
      };

      if (!res.ok || !data.verified || !data.session) {
        throw new Error(data.error || "Invalid 6-digit verification code.");
      }

      triggerShutterFlash();
      saveAuthSession(data.session);
      setSession(data.session);
      setStage("unlocked");

      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
        navigator.vibrate([25, 35, 45]);
      }

      onSuccess?.(data.session);
      if (redirectOnSuccess) {
        setTimeout(() => {
          router.push(redirectOnSuccess);
        }, 900);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Verification failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleDigitChange = (index: number, raw: string) => {
    const clean = raw.replace(/\D/g, "");
    if (!clean) {
      const next = [...digits];
      next[index] = "";
      setDigits(next);
      return;
    }

    // Support pasting 6 digits directly
    if (clean.length > 1) {
      const sliced = clean.slice(0, 6).split("");
      const next = ["", "", "", "", "", ""];
      sliced.forEach((ch, idx) => {
        next[idx] = ch;
      });
      setDigits(next);
      const focusIdx = Math.min(5, sliced.length - 1);
      inputRefs.current[focusIdx]?.focus();
      if (sliced.length === 6) {
        void handleVerifyOtp(next.join(""));
      }
      return;
    }

    const next = [...digits];
    next[index] = clean;
    setDigits(next);
    setErrorMsg(null);

    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    } else if (next.every((d) => /^\d$/.test(d))) {
      void handleVerifyOtp(next.join(""));
    }
  };

  const handleDigitKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleGuestAccess = () => {
    triggerShutterFlash();
    const guestSession: AuthSession = {
      identifier: "private-guest",
      displayName: "Private Guest",
      authenticatedAt: new Date().toISOString(),
      mode: "guest",
    };
    saveAuthSession(guestSession);
    setSession(guestSession);
    setStage("unlocked");
    onSuccess?.(guestSession);
    if (redirectOnSuccess) {
      setTimeout(() => router.push(redirectOnSuccess), 600);
    }
  };

  // Lens blade rotation tracks OTP progress (0 -> 90 deg across 6 digits, 135 deg on unlock)
  const apertureRotation = stage === "unlocked" ? 135 : stage === "otp" ? 20 + filledCount * 14 : 0;
  const focusProgress = stage === "unlocked" ? 1 : stage === "otp" ? filledCount / 6 : 0.15;

  return (
    <div
      className={`glass-card-gradient animated-gradient-border relative overflow-hidden rounded-3xl ${
        compact ? "p-5 sm:p-7" : "p-6 sm:p-10"
      }`}
    >
      {/* Camera Shutter Flash Pulse Overlay */}
      <AnimatePresence>
        {shutterFlash ? (
          <motion.div
            key="shutter-flash"
            initial={{ opacity: 0.85 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: DURATIONS.normal }}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-30 bg-white"
          />
        ) : null}
      </AnimatePresence>

      <div className="grid items-center gap-8 lg:grid-cols-12">
        {/* LEFT: Interactive Camera Lens & Viewfinder OTP Visualizer */}
        <div className="lg:col-span-5">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-slate-950">
            <Image
              src="/images/hero-rooftop.jpg"
              alt="Camera viewfinder optical preview behind OTP lens lock"
              width={900}
              height={675}
              sizes="(max-width: 1024px) 100vw, 420px"
              placeholder="blur"
              blurDataURL={CINEMATIC_BLUR_DATA_URL}
              className="h-full w-full object-cover opacity-35"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-br from-[#0a0a0f]/80 via-[#0a0a0f]/60 to-violet-950/75"
            />

            {/* Animated Viewfinder Corner Brackets tightening as digits fill */}
            <motion.div
              aria-hidden="true"
              animate={{
                scale: stage === "unlocked" ? 0.94 : 1 - filledCount * 0.01,
              }}
              transition={SPRINGS.snappy}
              className="pointer-events-none absolute inset-5"
            >
              <span
                className={`absolute top-0 left-0 h-5 w-5 border-t-2 border-l-2 transition-colors ${
                  stage === "unlocked" ? "border-emerald-400" : "border-[var(--accent-coral)]"
                }`}
              />
              <span
                className={`absolute top-0 right-0 h-5 w-5 border-t-2 border-r-2 transition-colors ${
                  stage === "unlocked" ? "border-emerald-400" : "border-[var(--accent-violet)]"
                }`}
              />
              <span
                className={`absolute bottom-0 left-0 h-5 w-5 border-b-2 border-l-2 transition-colors ${
                  stage === "unlocked" ? "border-emerald-400" : "border-[var(--accent-violet)]"
                }`}
              />
              <span
                className={`absolute right-0 bottom-0 h-5 w-5 border-r-2 border-b-2 transition-colors ${
                  stage === "unlocked" ? "border-emerald-400" : "border-[var(--accent-blue)]"
                }`}
              />
            </motion.div>

            {/* Center Animated Camera Aperture & Focus-Lock Ring */}
            <div className="absolute inset-0 flex flex-col items-center justify-center p-4">
              <div className="relative flex h-36 w-36 items-center justify-center">
                <svg viewBox="0 0 140 140" className="h-full w-full" aria-hidden="true">
                  <defs>
                    <linearGradient id="otpLensGrad" x1="0" y1="0" x2="140" y2="140">
                      <stop offset="0%" stopColor="#ff7a6b" />
                      <stop offset="50%" stopColor="#9b5cff" />
                      <stop offset="100%" stopColor="#4c8dff" />
                    </linearGradient>
                  </defs>

                  {/* Outer calibrated lens ring */}
                  <circle
                    cx="70"
                    cy="70"
                    r="62"
                    fill="none"
                    stroke="rgba(255,255,255,0.16)"
                    strokeWidth="2"
                    strokeDasharray="3 5"
                  />

                  {/* Focus lock progress arc */}
                  <motion.circle
                    cx="70"
                    cy="70"
                    r="54"
                    fill="none"
                    stroke={stage === "unlocked" ? "#10b981" : "url(#otpLensGrad)"}
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeDasharray={339.29}
                    initial={{ strokeDashoffset: 339.29 * 0.85 }}
                    animate={{
                      strokeDashoffset: 339.29 * (1 - focusProgress),
                    }}
                    transition={SPRINGS.snappy}
                    transform="rotate(-90 70 70)"
                  />

                  {/* Rotating 6-blade iris */}
                  <motion.g
                    animate={{ rotate: apertureRotation }}
                    transition={SPRINGS.snappy}
                    style={{ originX: "70px", originY: "70px" }}
                  >
                    {BLADE_ANGLES.map((deg) => (
                      <line
                        key={deg}
                        x1="70"
                        y1="26"
                        x2="96"
                        y2="52"
                        stroke="rgba(255,255,255,0.5)"
                        strokeWidth="2"
                        strokeLinecap="round"
                        transform={`rotate(${deg} 70 70)`}
                      />
                    ))}
                    <circle
                      cx="70"
                      cy="70"
                      r={stage === "unlocked" ? 28 : 18}
                      fill="rgba(10,10,15,0.72)"
                      stroke={stage === "unlocked" ? "#10b981" : "rgba(255,255,255,0.35)"}
                      strokeWidth="2"
                    />
                  </motion.g>
                </svg>

                {/* Center status icon */}
                <div className="absolute flex flex-col items-center justify-center text-center">
                  {stage === "unlocked" ? (
                    <CheckCircle2 className="h-7 w-7 text-emerald-400" aria-hidden="true" />
                  ) : stage === "otp" ? (
                    <span className="font-mono text-sm font-bold text-white">
                      {filledCount}/6
                    </span>
                  ) : (
                    <Aperture className="h-6 w-6 text-[var(--accent-coral)]" aria-hidden="true" />
                  )}
                </div>
              </div>

              {/* Camera telemetry readout bar */}
              <div className="mt-2 flex items-center gap-2 rounded-full border border-white/15 bg-black/70 px-3 py-1 font-mono text-[11px] text-[var(--text-secondary)] backdrop-blur-md">
                <span
                  className={`h-2 w-2 rounded-full ${
                    stage === "unlocked"
                      ? "bg-emerald-400"
                      : stage === "otp"
                        ? "animate-pulse bg-amber-400"
                        : "bg-[var(--accent-coral)]"
                  }`}
                />
                {stage === "unlocked"
                  ? "AF LOCKED • SHUTTER OPEN"
                  : stage === "otp"
                    ? `DIAL OTP • ${filledCount} OF 6 LOCKED`
                    : "35MM AUTH • STATELESS OTP"}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: Passwordless OTP Form */}
        <div className="lg:col-span-7">
          <AnimatePresence mode="wait">
            {stage === "identifier" ? (
              <motion.form
                key="stage-id"
                variants={VARIANTS.slideUp}
                initial="hidden"
                animate="visible"
                exit="exit"
                onSubmit={(e) => void handleSendOtp(e)}
                className="space-y-5"
              >
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/5 px-3 py-1 text-xs font-semibold text-[var(--accent-coral)]">
                    <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                    Camera-Shutter OTP Sign In
                  </span>
                  <h2 className="font-display mt-2.5 text-2xl font-bold sm:text-3xl">
                    Unlock Your Personal Coach Studio
                  </h2>
                  <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                    Passwordless 6-digit verification—stateless HMAC challenge with zero user
                    database or tracking.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="otp-identifier-input"
                    className="mb-2 block text-xs font-semibold tracking-wider text-[var(--text-secondary)] uppercase"
                  >
                    Email or Phone Number
                  </label>
                  <input
                    id="otp-identifier-input"
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => {
                      setIdentifier(e.target.value);
                      setErrorMsg(null);
                    }}
                    placeholder="photographer@example.com or +91 98765 43210"
                    className="min-h-[48px] w-full rounded-xl border border-[var(--border-strong)] bg-slate-950/70 px-4 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                  />
                </div>

                {errorMsg ? (
                  <p role="alert" className="text-xs font-medium text-rose-400">
                    {errorMsg}
                  </p>
                ) : null}

                <div className="flex flex-wrap items-center gap-3">
                  <Button type="submit" size="lg" disabled={busy} magnetic>
                    <KeyRound className="h-4 w-4" aria-hidden="true" />
                    {busy ? "Generating Shutter OTP..." : "Send 6-Digit OTP"}
                  </Button>

                  <Button type="button" variant="glass" size="lg" onClick={handleGuestAccess}>
                    <UserCheck className="h-4 w-4" aria-hidden="true" />
                    Continue as Guest
                  </Button>
                </div>

                <div className="flex items-center gap-2 text-xs text-emerald-400">
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    Zero PII stored on server • Instant 1-click Demo OTP works offline/no SMTP
                  </span>
                </div>
              </motion.form>
            ) : null}

            {stage === "otp" ? (
              <motion.div
                key="stage-otp"
                variants={VARIANTS.slideUp}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="space-y-5"
              >
                <div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-violet)] uppercase">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Focus Dial Verification
                  </span>
                  <h2 className="font-display mt-1.5 text-2xl font-bold">
                    Enter 6-Digit Shutter OTP
                  </h2>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    Code issued for <strong className="text-white">{identifier}</strong>
                  </p>
                </div>

                {/* Hackathon / Instant Demo OTP helper pill */}
                {demoCode ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-400/35 bg-emerald-500/10 px-4 py-2.5 text-xs">
                    <span className="text-emerald-200">
                      Demo Shutter OTP:{" "}
                      <strong className="font-mono tracking-widest text-white">{demoCode}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const split = demoCode.split("");
                        setDigits(split);
                        void handleVerifyOtp(demoCode);
                      }}
                      className="cursor-pointer rounded-lg bg-emerald-500/20 px-3 py-1 font-semibold text-emerald-200 hover:bg-emerald-500/30"
                    >
                      Autofill &amp; Unlock
                    </button>
                  </div>
                ) : null}

                {/* 6 Camera-Dial Digit Inputs */}
                <div role="group" aria-label="6-digit OTP verification code" className="flex gap-2 sm:gap-3">
                  {digits.map((digit, idx) => {
                    const locked = /^\d$/.test(digit);
                    return (
                      <motion.input
                        key={idx}
                        ref={(el) => {
                          inputRefs.current[idx] = el;
                        }}
                        type="text"
                        inputMode="numeric"
                        autoComplete={idx === 0 ? "one-time-code" : "off"}
                        maxLength={6}
                        aria-label={`OTP digit ${idx + 1}`}
                        value={digit}
                        onChange={(e) => handleDigitChange(idx, e.target.value)}
                        onKeyDown={(e) => handleDigitKeyDown(idx, e)}
                        animate={{ scale: locked ? 1.04 : 1 }}
                        transition={SPRINGS.snappy}
                        className={`h-14 w-11 rounded-xl border text-center font-mono text-xl font-bold transition-colors sm:h-16 sm:w-13 ${
                          locked
                            ? "border-emerald-400 bg-emerald-500/15 text-emerald-300 shadow-[0_0_16px_-4px_rgba(16,185,129,0.5)]"
                            : "border-[var(--border-strong)] bg-slate-950/75 text-white"
                        }`}
                      />
                    );
                  })}
                </div>

                {errorMsg ? (
                  <p role="alert" className="text-xs font-medium text-rose-400">
                    {errorMsg}
                  </p>
                ) : null}

                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    size="lg"
                    disabled={busy || filledCount < 6}
                    onClick={() => void handleVerifyOtp()}
                  >
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    {busy ? "Snapping Shutter..." : "Verify & Enter Studio"}
                  </Button>

                  <button
                    type="button"
                    disabled={resendTimer > 0 || busy}
                    onClick={() => void handleSendOtp()}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-4 text-xs font-semibold text-[var(--text-secondary)] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    {resendTimer > 0 ? `Resend in ${resendTimer}s` : "Resend OTP"}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setStage("identifier");
                      setErrorMsg(null);
                    }}
                    className="min-h-[44px] cursor-pointer px-2 text-xs text-[var(--text-muted)] hover:text-white"
                  >
                    Change ID
                  </button>
                </div>
              </motion.div>
            ) : null}

            {stage === "unlocked" && session ? (
              <motion.div
                key="stage-unlocked"
                variants={VARIANTS.scalePop}
                initial="hidden"
                animate="visible"
                className="space-y-4"
              >
                <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-3.5 py-1 text-xs font-semibold text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Shutter Unlocked • Session Active Locally
                </div>
                <h2 className="font-display text-2xl font-bold sm:text-3xl">
                  Welcome back, {session.displayName || deriveDisplayName(session.identifier)}
                </h2>
                <p className="text-sm text-[var(--text-secondary)]">
                  Your viewfinder studio, Style DNA, and client-side Photo Editor &amp; Animator are
                  ready.
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <Button size="lg" onClick={() => router.push("/app")}>
                    Enter Coach Studio
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                  <Button size="lg" variant="secondary" onClick={() => router.push("/editor")}>
                    Open Edit &amp; Animate
                  </Button>
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
