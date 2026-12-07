"use client";

import React from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, CheckCircle2, Sparkles, TrendingUp } from "lucide-react";
import { BeforeAfterSlider } from "@/components/ui/before-after-slider";
import { useAppContext } from "@/components/providers/app-providers";
import { SPRINGS } from "@/lib/motion/tokens";
import type { BeforeAfterResponse } from "@/lib/safety/schemas";

interface BeforeAfterPanelProps {
  beforeSrc: string;
  afterSrc: string;
  comparison: BeforeAfterResponse;
  onResetLoop: () => void;
}

export function BeforeAfterPanel({
  beforeSrc,
  afterSrc,
  comparison,
  onResetLoop,
}: BeforeAfterPanelProps) {
  const { dict } = useAppContext();
  const deltaPoints = comparison.objectiveScoreAfter - comparison.objectiveScoreBefore;
  const improved = deltaPoints > 0;

  return (
    <motion.section
      aria-label="Before and After Improvement Feedback"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={SPRINGS.gentle}
      className="glass-card-gradient rounded-3xl p-6 sm:p-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-emerald-400 uppercase">
            <TrendingUp className="h-4 w-4" aria-hidden="true" />
            Objective Technical Craft Loop
          </span>
          <h2 className="font-display text-2xl font-bold">{dict.beforeAfter.title}</h2>
        </div>

        <div className="flex items-center gap-3">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-white/5 px-4 py-2 text-center">
            <div className="text-[11px] text-[var(--text-muted)]">Before</div>
            <div className="font-display text-lg font-bold">{comparison.objectiveScoreBefore}</div>
          </div>
          <div
            className={`rounded-2xl border px-4 py-2 text-center ${
              improved
                ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-300"
                : "border-[var(--border-strong)] bg-white/5"
            }`}
          >
            <div className="text-[11px]">After Retake</div>
            <div className="font-display flex items-center gap-1 text-lg font-bold">
              {comparison.objectiveScoreAfter}
              {improved ? (
                <motion.span
                  initial={{ scale: 0.6 }}
                  animate={{ scale: 1 }}
                  transition={SPRINGS.bouncy}
                  className="inline-flex items-center text-xs"
                >
                  <Sparkles className="h-4 w-4 text-emerald-400" aria-hidden="true" />+{deltaPoints}
                </motion.span>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <p className="mt-3 text-sm text-[var(--text-secondary)]">{comparison.improvedSummary}</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <BeforeAfterSlider
            beforeSrc={beforeSrc}
            afterSrc={afterSrc}
            callouts={
              improved
                ? [
                    { xPercent: 34, yPercent: 30, label: "Improved framing" },
                    { xPercent: 66, yPercent: 56, label: "Cleaner light wrap" },
                  ]
                : []
            }
          />
          <p className="mt-2 text-center text-xs text-[var(--text-muted)]">
            {dict.beforeAfter.sliderHint}
          </p>
        </div>

        <div className="space-y-4 lg:col-span-5">
          <div className="space-y-2">
            <h3 className="text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase">
              {dict.beforeAfter.improved}
            </h3>
            {comparison.deltas.map((delta) => (
              <div
                key={delta.axis}
                className="rounded-2xl border border-[var(--border-subtle)] bg-white/[0.02] p-3.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold capitalize">{delta.axis}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                      delta.status === "improved"
                        ? "bg-emerald-500/20 text-emerald-300"
                        : delta.status === "needs_attention"
                          ? "bg-amber-500/20 text-amber-300"
                          : "bg-white/10 text-[var(--text-secondary)]"
                    }`}
                  >
                    {delta.status.replace("_", " ")}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">{delta.detail}</p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-[var(--accent-violet)]/40 bg-violet-500/10 p-4">
            <span className="text-[11px] font-semibold text-violet-300 uppercase">
              {dict.beforeAfter.nextStep}
            </span>
            <p className="mt-1 text-xs font-medium text-[var(--text-primary)]">
              {comparison.nextMicroTweak}
            </p>
          </div>

          {comparison.unchangedStrengths.length > 0 ? (
            <ul className="space-y-1 text-xs text-[var(--text-secondary)]">
              {comparison.unchangedStrengths.map((s) => (
                <li key={s} className="flex items-start gap-1.5">
                  <CheckCircle2
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400"
                    aria-hidden="true"
                  />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          ) : null}

          <button
            type="button"
            onClick={onResetLoop}
            className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-white/5 px-4 text-sm font-semibold transition hover:border-[var(--accent-violet)]"
          >
            Coach Another Shot
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </motion.section>
  );
}
