"use client";

import React, { useState } from "react";
import { Film, ImagePlus, Sliders } from "lucide-react";
import { PhotoAnimatorPanel } from "@/features/editor/photo-animator-panel";
import { PhotoEditorPanel } from "@/features/editor/photo-editor-panel";
import type { ClientTelemetry } from "@/lib/safety/schemas";
import { stripExifAndDownscale } from "@/lib/vision/exif-stripper";

const CREATIVE_SAMPLES = [
  { id: "hero", label: "Golden Hour Portrait", src: "/images/hero-rooftop.jpg" },
  { id: "street", label: "Neon Rain Street", src: "/images/street-rain.jpg" },
  { id: "couple", label: "Sunset Beach", src: "/images/couple-beach.jpg" },
  { id: "travel", label: "Sunrise Ridge", src: "/images/travel-mountain.jpg" },
  { id: "food", label: "Artisan Brunch", src: "/images/food-brunch.jpg" },
  { id: "before", label: "Backlit Cafe (Fix Me)", src: "/images/before-backlight.jpg" },
];

interface CreativeSuiteProps {
  initialImageSrc?: string;
  initialTab?: "edit" | "animate";
  telemetry?: ClientTelemetry | null;
}

export function CreativeSuite({
  initialImageSrc = "/images/hero-rooftop.jpg",
  initialTab = "edit",
  telemetry = null,
}: CreativeSuiteProps) {
  const [activeTab, setActiveTab] = useState<"edit" | "animate">(initialTab);
  const [imageSrc, setImageSrc] = useState<string>(initialImageSrc);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const clean = await stripExifAndDownscale(file);
      setImageSrc(clean.dataUrl);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not load photo.");
    } finally {
      e.target.value = "";
    }
  };

  return (
    <div className="space-y-6">
      {/* Toolbar: Mode tabs + Sample switcher + Upload */}
      <div className="glass-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4">
        <div className="flex items-center gap-2 rounded-xl bg-white/5 p-1">
          <button
            type="button"
            onClick={() => setActiveTab("edit")}
            className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg px-4 text-xs font-semibold transition ${
              activeTab === "edit"
                ? "brand-gradient-bg text-white"
                : "text-[var(--text-secondary)] hover:text-white"
            }`}
          >
            <Sliders className="h-3.5 w-3.5" aria-hidden="true" />
            Photo Editor
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("animate")}
            className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg px-4 text-xs font-semibold transition ${
              activeTab === "animate"
                ? "brand-gradient-bg text-white"
                : "text-[var(--text-secondary)] hover:text-white"
            }`}
          >
            <Film className="h-3.5 w-3.5" aria-hidden="true" />
            Photo Animator
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="creative-sample-select" className="sr-only">
            Choose sample photo
          </label>
          <select
            id="creative-sample-select"
            value={CREATIVE_SAMPLES.some((s) => s.src === imageSrc) ? imageSrc : ""}
            onChange={(e) => {
              if (e.target.value) setImageSrc(e.target.value);
            }}
            className="min-h-[38px] rounded-xl border border-[var(--border-subtle)] bg-slate-950/75 px-3 text-xs font-medium text-[var(--text-primary)]"
          >
            <option value="">Custom Photo</option>
            {CREATIVE_SAMPLES.map((s) => (
              <option key={s.id} value={s.src}>
                {s.label}
              </option>
            ))}
          </select>

          <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-white/5 px-3.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-violet)]">
            <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
            Upload Photo
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => void handleUpload(e)}
              className="sr-only"
            />
          </label>
        </div>
      </div>

      {errorMsg ? (
        <p role="alert" className="text-xs font-medium text-rose-400">
          {errorMsg}
        </p>
      ) : null}

      {activeTab === "edit" ? (
        <PhotoEditorPanel
          imageSrc={imageSrc}
          telemetry={telemetry}
          onSendToAnimator={(editedUrl) => {
            setImageSrc(editedUrl);
            setActiveTab("animate");
          }}
        />
      ) : (
        <PhotoAnimatorPanel imageSrc={imageSrc} />
      )}
    </div>
  );
}
