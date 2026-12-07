"use client";

import React, { useMemo, useState } from "react";
import { Download, Eye, Film, RotateCcw, Sliders, Sparkles, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ClientTelemetry } from "@/lib/safety/schemas";
import {
  applyFilmPreset,
  buildCssFilterString,
  computeAutoEnhanceAdjustments,
  DEFAULT_EDIT_ADJUSTMENTS,
  FILM_PRESETS,
  renderEditedPhotoToCanvas,
  type CropAspectRatio,
  type PhotoEditAdjustments,
} from "@/lib/vision/photo-editor";

interface PhotoEditorPanelProps {
  imageSrc: string;
  telemetry: ClientTelemetry | null;
  onExportEdited?: (editedDataUrl: string) => void;
  onSendToAnimator?: (editedDataUrl: string) => void;
}

const ASPECT_OPTIONS: Array<{ id: CropAspectRatio; label: string }> = [
  { id: "original", label: "Original" },
  { id: "4:3", label: "4:3" },
  { id: "1:1", label: "1:1" },
  { id: "16:9", label: "16:9" },
  { id: "9:16", label: "9:16" },
];

const SLIDER_CONTROLS: Array<{
  key: keyof Pick<
    PhotoEditAdjustments,
    "exposure" | "contrast" | "highlights" | "shadows" | "warmth" | "saturation" | "vignette" | "rotationDeg"
  >;
  label: string;
  min: number;
  max: number;
  step?: number;
  unit?: string;
}> = [
  { key: "exposure", label: "Exposure", min: -100, max: 100 },
  { key: "contrast", label: "Contrast", min: -50, max: 80 },
  { key: "shadows", label: "Shadows", min: -100, max: 100 },
  { key: "highlights", label: "Highlights", min: -100, max: 100 },
  { key: "warmth", label: "Warmth", min: -50, max: 50 },
  { key: "saturation", label: "Saturation", min: -100, max: 100 },
  { key: "vignette", label: "Vignette", min: 0, max: 100 },
  { key: "rotationDeg", label: "Straighten", min: -15, max: 15, step: 0.5, unit: "°" },
];

export function PhotoEditorPanel({
  imageSrc,
  telemetry,
  onExportEdited,
  onSendToAnimator,
}: PhotoEditorPanelProps) {
  const [adj, setAdj] = useState<PhotoEditAdjustments>(DEFAULT_EDIT_ADJUSTMENTS);
  const [compareOriginal, setCompareOriginal] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const cssFilter = useMemo(() => buildCssFilterString(adj), [adj]);

  const previewAspectClass =
    adj.cropAspect === "1:1"
      ? "aspect-square"
      : adj.cropAspect === "16:9"
        ? "aspect-video"
        : adj.cropAspect === "9:16"
          ? "aspect-[9/16] max-h-[420px] mx-auto"
          : "aspect-[4/3]";

  const renderBakedDataUrl = async (): Promise<string> => {
    const img = new Image();
    img.src = imageSrc;
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Failed to load image for export."));
    });
    const canvas = document.createElement("canvas");
    renderEditedPhotoToCanvas(img, canvas, adj, 1280);
    return canvas.toDataURL("image/jpeg", 0.92);
  };

  const handleDownload = async () => {
    try {
      const dataUrl = await renderBakedDataUrl();
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = `photocoach-edit-${Date.now()}.jpg`;
      link.click();
      onExportEdited?.(dataUrl);
      setStatusMessage("Exported EXIF-free edited JPEG cleanly.");
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : "Export failed.");
    }
  };

  const handleSendToAnimator = async () => {
    try {
      const dataUrl = await renderBakedDataUrl();
      onSendToAnimator?.(dataUrl);
      setStatusMessage("Loaded edited frame into Photo Animator.");
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : "Could not send frame.");
    }
  };

  const handleCoachAutoFix = () => {
    setAdj(computeAutoEnhanceAdjustments(telemetry));
    setStatusMessage("Applied AI Coach Auto-Fix from scene luminance & horizon tilt.");
  };

  return (
    <section aria-label="Client-side Photo Editor" className="grid gap-6 lg:grid-cols-12">
      {/* Live Edited Preview */}
      <div className="space-y-4 lg:col-span-7">
        <div className="glass-card-gradient rounded-3xl p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <Sliders className="h-4 w-4 text-[var(--accent-coral)]" aria-hidden="true" />
              <span>Non-Destructive Photo Editor (100% On-Device)</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCompareOriginal((v) => !v)}
                aria-pressed={compareOriginal}
                className={`inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition ${
                  compareOriginal
                    ? "border-amber-400/50 bg-amber-500/15 text-amber-300"
                    : "border-[var(--border-subtle)] text-[var(--text-secondary)]"
                }`}
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                {compareOriginal ? "Showing Original" : "Compare Original"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setAdj(DEFAULT_EDIT_ADJUSTMENTS);
                  setStatusMessage("Reset all adjustments.");
                }}
                className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 text-xs text-[var(--text-secondary)] hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset
              </button>
            </div>
          </div>

          <div
            className={`relative w-full overflow-hidden rounded-2xl bg-slate-950 ${previewAspectClass}`}
          >
            <img
              src={imageSrc}
              alt="Edited frame preview"
              style={
                compareOriginal
                  ? undefined
                  : {
                      filter: cssFilter,
                      transform: `rotate(${adj.rotationDeg}deg) scale(${
                        1 + Math.abs(adj.rotationDeg) * 0.025
                      })`,
                    }
              }
              className="h-full w-full object-cover transition-[filter,transform] duration-150"
            />
            {!compareOriginal && adj.vignette > 0 ? (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background: `radial-gradient(circle, transparent 42%, rgba(5,5,10,${(
                    adj.vignette / 135
                  ).toFixed(2)}) 100%)`,
                }}
              />
            ) : null}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={handleCoachAutoFix}>
                <Wand2 className="h-4 w-4" aria-hidden="true" />
                AI Coach Auto-Fix
              </Button>
              <Button size="sm" variant="secondary" onClick={() => void handleDownload()}>
                <Download className="h-4 w-4" aria-hidden="true" />
                Download Edited JPEG
              </Button>
              {onSendToAnimator ? (
                <Button size="sm" variant="glass" onClick={() => void handleSendToAnimator()}>
                  <Film className="h-4 w-4" aria-hidden="true" />
                  Animate This Edit →
                </Button>
              ) : null}
            </div>
          </div>

          {statusMessage ? (
            <p role="status" className="mt-2.5 text-xs font-medium text-emerald-400">
              {statusMessage}
            </p>
          ) : null}
        </div>
      </div>

      {/* Controls Sidebar */}
      <div className="space-y-4 lg:col-span-5">
        {/* Film Looks */}
        <div className="glass-card rounded-3xl p-5">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            <Sparkles className="h-3.5 w-3.5 text-[var(--accent-violet)]" aria-hidden="true" />
            35mm Film Looks
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {FILM_PRESETS.map((preset) => {
              const active = adj.preset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setAdj((prev) => applyFilmPreset(prev, preset.id))}
                  className={`min-h-[40px] cursor-pointer rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                    active
                      ? "border-transparent brand-gradient-bg text-white"
                      : "border-[var(--border-subtle)] bg-white/[0.02] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {/* Aspect Crop */}
          <div className="mt-4">
            <span className="mb-2 block text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase">
              Crop Aspect
            </span>
            <div className="flex flex-wrap gap-1.5">
              {ASPECT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAdj((prev) => ({ ...prev, cropAspect: opt.id }))}
                  className={`min-h-[34px] cursor-pointer rounded-lg border px-3 text-xs font-semibold transition ${
                    adj.cropAspect === opt.id
                      ? "border-[var(--accent-violet)] bg-violet-500/20 text-white"
                      : "border-[var(--border-subtle)] text-[var(--text-secondary)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Fine-Tuning Sliders */}
        <div className="glass-card rounded-3xl p-5 space-y-3">
          {SLIDER_CONTROLS.map((ctrl) => (
            <div key={ctrl.key} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor={`edit-${ctrl.key}`} className="font-medium text-[var(--text-secondary)]">
                  {ctrl.label}
                </label>
                <span className="font-mono text-[11px] text-[var(--text-primary)]">
                  {adj[ctrl.key]}
                  {ctrl.unit ?? ""}
                </span>
              </div>
              <input
                id={`edit-${ctrl.key}`}
                type="range"
                min={ctrl.min}
                max={ctrl.max}
                step={ctrl.step ?? 1}
                value={adj[ctrl.key]}
                onChange={(e) =>
                  setAdj((prev) => ({
                    ...prev,
                    [ctrl.key]: Number(e.target.value),
                  }))
                }
                className="h-2 w-full cursor-pointer accent-[var(--accent-violet)]"
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
