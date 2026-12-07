"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  GraduationCap,
  Sliders,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import { ApertureLoader } from "@/components/ui/aperture-loader";
import { useAppContext } from "@/components/providers/app-providers";
import { DURATIONS, VARIANTS } from "@/lib/motion/tokens";
import type { CoachingResponse, UserProfile } from "@/lib/safety/schemas";

interface CoachingPanelProps {
  coaching: CoachingResponse | null;
  isLoading: boolean;
  profile: UserProfile;
  onToggleProMode: () => void;
  onToggleVoice: () => void;
}

const SEVERITY_BADGE: Record<string, string> = {
  critical: "bg-rose-500/20 text-rose-300 border-rose-500/40",
  important: "bg-amber-500/20 text-amber-300 border-amber-500/40",
  polish: "bg-sky-500/20 text-sky-300 border-sky-500/40",
};

export function CoachingPanel({
  coaching,
  isLoading,
  profile,
  onToggleProMode,
  onToggleVoice,
}: CoachingPanelProps) {
  const { dict } = useAppContext();
  const [openWhyIndex, setOpenWhyIndex] = useState<number | null>(0);

  // Speak topAction when voiceGuidance is enabled
  useEffect(() => {
    if (!coaching || !profile.voiceGuidance) return;
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(coaching.topAction);
    utterance.rate = 1.02;
    utterance.lang = profile.preferredLocale === "hi" ? "hi-IN" : "en-US";
    window.speechSynthesis.speak(utterance);

    return () => {
      window.speechSynthesis.cancel();
    };
  }, [coaching, profile.voiceGuidance, profile.preferredLocale]);

  return (
    <section
      aria-label="AI Photography Coaching Feedback"
      className="glass-card rounded-3xl p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[var(--accent-coral)]" aria-hidden="true" />
          <h2 className="font-display text-base font-bold">Coach Direction</h2>
          {coaching ? (
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] capitalize">
              {coaching.sceneType} • {coaching.source}
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleProMode}
            className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3 text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <Sliders className="h-3.5 w-3.5" aria-hidden="true" />
            {profile.skillLevel === "pro" ? dict.coach.proMode : dict.coach.beginnerMode}
          </button>

          <button
            type="button"
            onClick={onToggleVoice}
            aria-pressed={profile.voiceGuidance}
            className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition ${
              profile.voiceGuidance
                ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-300"
                : "border-[var(--border-subtle)] text-[var(--text-secondary)]"
            }`}
          >
            {profile.voiceGuidance ? (
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {profile.voiceGuidance ? dict.coach.voiceOn : dict.coach.voiceOff}
          </button>
        </div>
      </div>

      {isLoading ? (
        <ApertureLoader label="Analyzing light, pose, and framing..." />
      ) : !coaching ? (
        <div className="py-10 text-center text-sm text-[var(--text-secondary)]">
          Capture a frame, upload an image, or pick a sample to receive top-3 prioritized coaching
          cues.
        </div>
      ) : (
        <motion.div
          variants={VARIANTS.fadeIn}
          initial="hidden"
          animate="visible"
          className="mt-4 space-y-4"
        >
          {/* Low-confidence reframe notice */}
          {coaching.needsReframe ? (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-2xl border border-amber-400/40 bg-amber-500/10 p-4 text-xs text-amber-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
              <div>
                <p className="font-semibold">{dict.coach.reframeTitle}</p>
                <p className="mt-1 opacity-90">{coaching.topAction}</p>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-[var(--accent-violet)]/40 bg-violet-500/10 p-4">
              <span className="text-[11px] font-semibold tracking-wider text-violet-300 uppercase">
                #1 Next Move (5 sec)
              </span>
              <p className="font-display mt-1 text-base font-bold text-[var(--text-primary)]">
                {coaching.topAction}
              </p>
            </div>
          )}

          {/* Safety flag badge if reframed */}
          {coaching.safetyFlags.length > 0 ? (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
              Ethical Guardrail Active: Only technical photo craft is evaluated.
            </div>
          ) : null}

          {/* Prioritized Issues (Max 3) */}
          <div className="space-y-3">
            {coaching.issues.length === 0 ? (
              <div className="flex items-center gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300">
                <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                {dict.coach.noIssues}
              </div>
            ) : (
              coaching.issues.map((issue, idx) => {
                const isOpen = openWhyIndex === idx;
                return (
                  <motion.div
                    key={`${issue.category}-${idx}`}
                    variants={VARIANTS.tipCard}
                    initial="hidden"
                    animate="visible"
                    className="rounded-2xl border border-[var(--border-subtle)] bg-white/[0.02] p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                            SEVERITY_BADGE[issue.severity] ?? SEVERITY_BADGE.polish
                          }`}
                        >
                          {issue.severity}
                        </span>
                        <span className="text-xs font-semibold text-[var(--text-muted)] capitalize">
                          {issue.category}
                        </span>
                      </div>
                    </div>

                    <p className="mt-2 text-sm text-[var(--text-secondary)]">{issue.tip}</p>
                    <p className="mt-1.5 text-sm font-semibold text-[var(--text-primary)]">
                      → {issue.action}
                    </p>

                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenWhyIndex(isOpen ? null : idx)}
                      className="mt-2.5 inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[var(--accent-coral)] hover:underline"
                    >
                      <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                      {dict.coach.whyBtn}
                      <ChevronDown
                        className={`h-3.5 w-3.5 transition-transform ${isOpen ? "rotate-180" : ""}`}
                        aria-hidden="true"
                      />
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen ? (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: DURATIONS.fast }}
                          className="overflow-hidden"
                        >
                          <p className="mt-2 rounded-xl bg-white/[0.03] p-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                            {issue.why}
                          </p>
                        </motion.div>
                      ) : null}
                    </AnimatePresence>
                  </motion.div>
                );
              })
            )}
          </div>

          {/* Pro Camera Settings Strip */}
          {profile.skillLevel === "pro" && coaching.proSettings ? (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-slate-950/60 p-4">
              <span className="text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                Suggested Pro Exposure Baseline
              </span>
              <div className="mt-2 grid grid-cols-5 gap-2 text-center font-mono text-xs">
                <div className="rounded-lg bg-white/5 p-2">{coaching.proSettings.iso}</div>
                <div className="rounded-lg bg-white/5 p-2">{coaching.proSettings.aperture}</div>
                <div className="rounded-lg bg-white/5 p-2">{coaching.proSettings.shutter}</div>
                <div className="rounded-lg bg-white/5 p-2">{coaching.proSettings.ev}</div>
                <div className="rounded-lg bg-white/5 p-2">{coaching.proSettings.focalLength}</div>
              </div>
            </div>
          ) : null}

          {/* Positives */}
          {coaching.positives.length > 0 ? (
            <div className="space-y-1.5 pt-1">
              <span className="text-xs font-semibold text-emerald-400">
                What is already working
              </span>
              <ul className="space-y-1 text-xs text-[var(--text-secondary)]">
                {coaching.positives.map((pos) => (
                  <li key={pos} className="flex items-start gap-1.5">
                    <CheckCircle2
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400"
                      aria-hidden="true"
                    />
                    <span>{pos}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </motion.div>
      )}
    </section>
  );
}
