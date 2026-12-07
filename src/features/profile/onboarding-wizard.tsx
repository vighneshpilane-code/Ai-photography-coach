"use client";

import React from "react";
import { motion } from "framer-motion";
import { Camera, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppContext } from "@/components/providers/app-providers";
import { DEVICE_TYPES, PHOTO_STYLES, SKILL_LEVELS } from "@/lib/constants";
import { VARIANTS } from "@/lib/motion/tokens";
import type { UserProfile } from "@/lib/safety/schemas";

const STYLE_DNA_OPTIONS = [
  { id: "warm-shadows", label: "Warm Shadows" },
  { id: "clean-frames", label: "Clean Negative Space" },
  { id: "natural-candid", label: "Unposed Candid" },
  { id: "bold-contrast", label: "Bold Contrast" },
  { id: "shallow-dof", label: "Soft Background Blur" },
  { id: "symmetrical-lines", label: "Leading Lines" },
];

interface OnboardingWizardProps {
  profile: UserProfile;
  onChange: (next: UserProfile) => void;
  onComplete: () => void;
}

export function OnboardingWizard({ profile, onChange, onComplete }: OnboardingWizardProps) {
  const { dict } = useAppContext();

  const toggleTag = (tagId: string) => {
    const exists = profile.styleDnaTags.includes(tagId);
    const nextTags = exists
      ? profile.styleDnaTags.filter((t) => t !== tagId)
      : [...profile.styleDnaTags, tagId].slice(0, 4);
    onChange({ ...profile, styleDnaTags: nextTags });
  };

  return (
    <motion.section
      aria-labelledby="onboarding-heading"
      variants={VARIANTS.slideUp}
      initial="hidden"
      animate="visible"
      exit="exit"
      className="mx-auto max-w-2xl"
    >
      <div className="glass-card-gradient rounded-3xl p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <div className="brand-gradient-bg flex h-11 w-11 items-center justify-center rounded-2xl text-white">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 id="onboarding-heading" className="font-display text-2xl font-bold">
              {dict.onboarding.title}
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">{dict.onboarding.subtitle}</p>
          </div>
        </div>

        <div className="mt-6 space-y-5">
          {/* Skill Level */}
          <div>
            <span className="mb-2 block text-xs font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
              {dict.onboarding.skillLabel}
            </span>
            <div className="grid grid-cols-3 gap-2">
              {SKILL_LEVELS.map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => onChange({ ...profile, skillLevel: level })}
                  className={`min-h-[44px] cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold capitalize transition ${
                    profile.skillLevel === level
                      ? "brand-gradient-bg border-transparent text-white"
                      : "border-[var(--border-subtle)] bg-white/[0.02] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  {level === "pro" ? "Pro (ISO/EV)" : level}
                </button>
              ))}
            </div>
          </div>

          {/* Visual Style */}
          <div>
            <span className="mb-2 block text-xs font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
              {dict.onboarding.styleLabel}
            </span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {PHOTO_STYLES.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => onChange({ ...profile, style: st })}
                  className={`min-h-[44px] cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold capitalize transition ${
                    profile.style === st
                      ? "border-[var(--accent-violet)] bg-violet-500/20 text-white"
                      : "border-[var(--border-subtle)] bg-white/[0.02] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* Device Type */}
          <div>
            <span className="mb-2 block text-xs font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
              {dict.onboarding.deviceLabel}
            </span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {DEVICE_TYPES.map((dev) => (
                <button
                  key={dev}
                  type="button"
                  onClick={() => onChange({ ...profile, deviceType: dev })}
                  className={`min-h-[44px] cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold capitalize transition ${
                    profile.deviceType === dev
                      ? "border-[var(--accent-coral)] bg-rose-500/15 text-white"
                      : "border-[var(--border-subtle)] bg-white/[0.02] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  {dev.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          {/* Style DNA Reference Tags */}
          <div>
            <span className="mb-2 block text-xs font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
              Style DNA References (Pick up to 4)
            </span>
            <div className="flex flex-wrap gap-2">
              {STYLE_DNA_OPTIONS.map((tag) => {
                const selected = profile.styleDnaTags.includes(tag.id);
                return (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => toggleTag(tag.id)}
                    className={`min-h-[38px] cursor-pointer rounded-full border px-3.5 text-xs font-medium transition ${
                      selected
                        ? "border-emerald-400/60 bg-emerald-500/15 text-emerald-300"
                        : "border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    {tag.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Goal Input */}
          <div>
            <label
              htmlFor="coach-goal-input"
              className="mb-2 block text-xs font-semibold tracking-wider text-[var(--text-secondary)] uppercase"
            >
              {dict.onboarding.goalLabel}
            </label>
            <input
              id="coach-goal-input"
              type="text"
              value={profile.goal}
              maxLength={120}
              onChange={(e) => onChange({ ...profile, goal: e.target.value })}
              className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-slate-950/60 px-4 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              placeholder="e.g. Portraits in natural light, street stories..."
            />
          </div>
        </div>

        <div className="mt-7 flex justify-end">
          <Button size="lg" onClick={onComplete}>
            <Camera className="h-5 w-5" aria-hidden="true" />
            {dict.onboarding.startBtn}
          </Button>
        </div>
      </div>
    </motion.section>
  );
}
