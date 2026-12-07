"use client";

import React from "react";
import { ShieldCheck, X } from "lucide-react";
import type { ClientTelemetry, ImagePayload, UserProfile } from "@/lib/safety/schemas";

interface PayloadInspectorModalProps {
  open: boolean;
  onClose: () => void;
  sendFramesToAi: boolean;
  imagePayload: ImagePayload | null;
  telemetry: ClientTelemetry | null;
  profile: UserProfile;
}

export function PayloadInspectorModal({
  open,
  onClose,
  sendFramesToAi,
  imagePayload,
  telemetry,
  profile,
}: PayloadInspectorModalProps) {
  if (!open) return null;

  const previewJson = {
    mode: sendFramesToAi ? "stateless-gemini-api" : "100%-on-device-zero-network",
    image: imagePayload
      ? {
          mimeType: imagePayload.mimeType,
          dimensions: `${imagePayload.width}x${imagePayload.height}`,
          exifStripped: imagePayload.exifStripped,
          approxSizeKb: Math.round((imagePayload.base64.length * 0.75) / 1024),
          serverStored: false,
        }
      : "No image attached yet",
    telemetry: telemetry
      ? {
          lightingCondition: telemetry.lightingCondition,
          meanLuma: Math.round(telemetry.meanLuma),
          horizonTiltDeg: Number(telemetry.horizonTiltDeg.toFixed(1)),
          thirdsAlignmentScore: Number(telemetry.thirdsAlignmentScore.toFixed(2)),
        }
      : null,
    profile: {
      skillLevel: profile.skillLevel,
      style: profile.style,
      deviceType: profile.deviceType,
    },
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="inspector-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
    >
      <div className="glass-card-gradient w-full max-w-xl rounded-3xl p-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-emerald-400" aria-hidden="true" />
            <h2 id="inspector-title" className="font-display text-lg font-bold">
              What is sent to AI?
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close payload inspector"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
          {sendFramesToAi
            ? "When you request coaching, only this EXIF-stripped downscaled frame and non-identifying framing telemetry are sent over HTTPS to a stateless memory-only route."
            : "AI cloud framing is currently OFF. Zero network requests are made—everything stays inside your browser."}
        </p>

        <pre className="mt-4 max-h-72 overflow-auto rounded-2xl border border-[var(--border-subtle)] bg-slate-950/90 p-4 font-mono text-xs text-emerald-300">
          {JSON.stringify(previewJson, null, 2)}
        </pre>
      </div>
    </div>
  );
}
