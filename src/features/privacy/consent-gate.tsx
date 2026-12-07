"use client";

import React from "react";
import { motion } from "framer-motion";
import { Camera, Lock, Mic, ShieldCheck, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useAppContext } from "@/components/providers/app-providers";
import { VARIANTS } from "@/lib/motion/tokens";
import type { ConsentState } from "@/lib/safety/schemas";

interface ConsentGateProps {
  consent: ConsentState;
  onChange: (next: ConsentState) => void;
  onContinue: () => void;
  onDeleteAll: () => void;
}

export function ConsentGate({ consent, onChange, onContinue, onDeleteAll }: ConsentGateProps) {
  const { dict } = useAppContext();

  return (
    <motion.section
      aria-labelledby="consent-heading"
      variants={VARIANTS.slideUp}
      initial="hidden"
      animate="visible"
      exit="exit"
      className="mx-auto max-w-2xl"
    >
      <div className="glass-card-gradient rounded-3xl p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <h1 id="consent-heading" className="font-display text-2xl font-bold">
              {dict.consent.title}
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">{dict.consent.subtitle}</p>
          </div>
        </div>

        <div className="mt-6 space-y-3">
          <Switch
            id="consent-camera"
            checked={consent.cameraAllowed}
            onCheckedChange={(cameraAllowed) => onChange({ ...consent, cameraAllowed })}
            label={dict.consent.cameraLabel}
            description={dict.consent.cameraDesc}
          />
          <Switch
            id="consent-mic"
            checked={consent.microphoneAllowed}
            onCheckedChange={(microphoneAllowed) => onChange({ ...consent, microphoneAllowed })}
            label={dict.consent.micLabel}
            description={dict.consent.micDesc}
          />
          <Switch
            id="consent-ai"
            checked={consent.sendFramesToAi}
            onCheckedChange={(sendFramesToAi) => onChange({ ...consent, sendFramesToAi })}
            label={dict.consent.aiLabel}
            description={dict.consent.aiDesc}
          />
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-white/[0.02] px-4 py-3 text-xs">
          <span className="inline-flex items-center gap-2 font-medium text-[var(--text-secondary)]">
            {consent.sendFramesToAi ? (
              <>
                <Sparkles className="h-4 w-4 text-[var(--accent-violet)]" aria-hidden="true" />
                <span>Gemini Cloud Coaching Enabled (EXIF stripped, 0 bytes saved)</span>
              </>
            ) : (
              <>
                <Lock className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                <span className="text-emerald-300">{dict.consent.aiOffBadge}</span>
              </>
            )}
          </span>
          <span className="inline-flex items-center gap-2 text-[var(--text-muted)]">
            <Camera className="h-3.5 w-3.5" aria-hidden="true" />
            <Mic className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <Button variant="ghost" size="sm" onClick={onDeleteAll}>
            <Trash2 className="h-4 w-4 text-rose-400" aria-hidden="true" />
            {dict.consent.deleteAllBtn}
          </Button>
          <Button size="lg" onClick={onContinue}>
            {dict.consent.continueBtn}
          </Button>
        </div>
      </div>
    </motion.section>
  );
}
