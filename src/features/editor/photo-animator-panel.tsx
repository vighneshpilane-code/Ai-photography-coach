"use client";

import React, { useEffect, useRef, useState } from "react";
import { Download, Film, Pause, Play, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DEFAULT_ANIMATION_CONFIG,
  exportAnimatedPhotoWebm,
  PHOTO_ANIMATION_PRESETS,
  renderAnimatedPhotoFrame,
  type PhotoAnimationConfig,
} from "@/lib/vision/photo-animator";

interface PhotoAnimatorPanelProps {
  imageSrc: string;
}

export function PhotoAnimatorPanel({ imageSrc }: PhotoAnimatorPanelProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const [config, setConfig] = useState<PhotoAnimationConfig>(DEFAULT_ANIMATION_CONFIG);
  const [playing, setPlaying] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    const img = new Image();
    img.src = imageSrc;
    img.onload = () => {
      imgRef.current = img;
    };
  }, [imageSrc]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let rafId = 0;
    const startMs = performance.now();

    const draw = (now: number) => {
      const img = imgRef.current;
      if (img && (img.naturalWidth || img.width) > 0) {
        const cycleMs = (config.durationSec * 1000) / Math.max(0.5, config.speed);
        const progress = !playing || reduced ? 0.35 : ((now - startMs) % cycleMs) / cycleMs;

        renderAnimatedPhotoFrame(
          ctx,
          img,
          img.naturalWidth || img.width,
          img.naturalHeight || img.height,
          canvas.width,
          canvas.height,
          config,
          progress,
        );
      }

      if (playing && !reduced) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [config, playing, imageSrc]);

  const handleExportVideo = async () => {
    const img = imgRef.current;
    if (!img) {
      setStatusMessage("Image still loading—try again in a moment.");
      return;
    }

    setExporting(true);
    setExportProgress(0);
    setStatusMessage(null);

    try {
      const blob = await exportAnimatedPhotoWebm({
        source: img,
        srcWidth: img.naturalWidth || img.width,
        srcHeight: img.naturalHeight || img.height,
        config,
        onProgress: setExportProgress,
      });

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `photocoach-${config.preset}-${Date.now()}.webm`;
      link.click();
      URL.revokeObjectURL(url);
      setStatusMessage("Exported animated .webm clip cleanly!");
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : "Could not export animated video in this browser.",
      );
    } finally {
      setExporting(false);
    }
  };

  return (
    <section aria-label="Photo Animation Studio" className="grid gap-6 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-7">
        <div className="glass-card-gradient rounded-3xl p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <Film className="h-4 w-4 text-[var(--accent-violet)]" aria-hidden="true" />
              <span>60fps Photo Animation Canvas</span>
            </div>

            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-3 text-xs font-semibold text-[var(--text-primary)]"
            >
              {playing ? (
                <>
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  Play
                </>
              )}
            </button>
          </div>

          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-slate-950">
            <canvas
              ref={canvasRef}
              width={960}
              height={720}
              aria-label="Live animated photo canvas preview"
              className="h-full w-full object-cover"
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <Button size="sm" disabled={exporting} onClick={() => void handleExportVideo()}>
              <Download className="h-4 w-4" aria-hidden="true" />
              {exporting ? `Rendering Video (${exportProgress}%)` : "Export Animated Video (.webm)"}
            </Button>
            <span className="text-xs text-[var(--text-muted)]">
              Rendered 100% locally via Canvas captureStream
            </span>
          </div>

          {statusMessage ? (
            <p role="status" className="mt-2.5 text-xs font-medium text-emerald-400">
              {statusMessage}
            </p>
          ) : null}
        </div>
      </div>

      <div className="space-y-4 lg:col-span-5">
        <div className="glass-card rounded-3xl p-5">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            <Sparkles className="h-3.5 w-3.5 text-[var(--accent-coral)]" aria-hidden="true" />
            Motion Presets
          </div>

          <div className="space-y-2">
            {PHOTO_ANIMATION_PRESETS.map((preset) => {
              const active = config.preset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setConfig((prev) => ({ ...prev, preset: preset.id }))}
                  className={`w-full cursor-pointer rounded-2xl border p-3 text-left transition ${
                    active
                      ? "border-[var(--accent-violet)] bg-violet-500/15"
                      : "border-[var(--border-subtle)] bg-white/[0.02] hover:border-[var(--border-strong)]"
                  }`}
                >
                  <div className="text-xs font-bold text-[var(--text-primary)]">{preset.label}</div>
                  <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                    {preset.description}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="glass-card rounded-3xl p-5 space-y-4">
          <div>
            <span className="mb-2 block text-xs font-semibold text-[var(--text-secondary)]">
              Loop Duration
            </span>
            <div className="grid grid-cols-3 gap-2">
              {[3, 5, 8].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setConfig((prev) => ({ ...prev, durationSec: sec }))}
                  className={`min-h-[38px] cursor-pointer rounded-xl border text-xs font-semibold ${
                    config.durationSec === sec
                      ? "border-transparent brand-gradient-bg text-white"
                      : "border-[var(--border-subtle)] text-[var(--text-secondary)]"
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="mb-2 block text-xs font-semibold text-[var(--text-secondary)]">
              Motion Speed
            </span>
            <div className="grid grid-cols-3 gap-2">
              {[0.5, 1, 1.5].map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => setConfig((prev) => ({ ...prev, speed: spd }))}
                  className={`min-h-[38px] cursor-pointer rounded-xl border text-xs font-semibold ${
                    config.speed === spd
                      ? "border-[var(--accent-coral)] bg-rose-500/15 text-white"
                      : "border-[var(--border-subtle)] text-[var(--text-secondary)]"
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="anim-intensity" className="font-semibold text-[var(--text-secondary)]">
                Motion Intensity
              </label>
              <span className="font-mono text-[11px]">{Math.round(config.intensity * 100)}%</span>
            </div>
            <input
              id="anim-intensity"
              type="range"
              min={0.35}
              max={1}
              step={0.05}
              value={config.intensity}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, intensity: Number(e.target.value) }))
              }
              className="mt-1.5 h-2 w-full cursor-pointer accent-[var(--accent-violet)]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
