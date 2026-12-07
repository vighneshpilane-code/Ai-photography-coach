"use client";

import React, { useState } from "react";
import Image from "next/image";
import { MoveHorizontal } from "lucide-react";
import { CINEMATIC_BLUR_DATA_URL } from "@/lib/images/blur-placeholder";

interface CalloutPin {
  xPercent: number;
  yPercent: number;
  label: string;
}

interface BeforeAfterSliderProps {
  beforeSrc: string;
  afterSrc: string;
  beforeAlt?: string;
  afterAlt?: string;
  beforeLabel?: string;
  afterLabel?: string;
  callouts?: CalloutPin[];
  showThirdsGrid?: boolean;
}

export function BeforeAfterSlider({
  beforeSrc,
  afterSrc,
  beforeAlt = "Original photo before coaching",
  afterAlt = "Retake photo after coaching",
  beforeLabel = "Before",
  afterLabel = "After Coach",
  callouts = [],
  showThirdsGrid = true,
}: BeforeAfterSliderProps) {
  const [position, setPosition] = useState(50);

  return (
    <div className="space-y-3">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-black/40 select-none">
        {/* After image (full base layer) */}
        <Image
          src={afterSrc}
          alt={afterAlt}
          width={1200}
          height={900}
          sizes="(max-width: 1024px) 100vw, 680px"
          placeholder="blur"
          blurDataURL={CINEMATIC_BLUR_DATA_URL}
          className="h-full w-full object-cover"
          draggable={false}
        />

        {/* Before image clipped to slider position */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
        >
          <Image
            src={beforeSrc}
            alt={beforeAlt}
            width={1200}
            height={900}
            sizes="(max-width: 1024px) 100vw, 680px"
            placeholder="blur"
            blurDataURL={CINEMATIC_BLUR_DATA_URL}
            className="h-full w-full object-cover"
            draggable={false}
          />
        </div>

        {/* Optional Rule-of-Thirds & highlighted focus zone */}
        {showThirdsGrid ? (
          <svg
            aria-hidden="true"
            viewBox="0 0 400 300"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-45"
          >
            <line x1="133.3" y1="0" x2="133.3" y2="300" stroke="white" strokeWidth="0.8" strokeDasharray="4 4" />
            <line x1="266.6" y1="0" x2="266.6" y2="300" stroke="white" strokeWidth="0.8" strokeDasharray="4 4" />
            <line x1="0" y1="100" x2="400" y2="100" stroke="white" strokeWidth="0.8" strokeDasharray="4 4" />
            <line x1="0" y1="200" x2="400" y2="200" stroke="white" strokeWidth="0.8" strokeDasharray="4 4" />
          </svg>
        ) : null}

        {/* Improvement callout pins with animated indicator arrows */}
        {callouts.map((pin) => (
          <div
            key={pin.label}
            style={{ left: `${pin.xPercent}%`, top: `${pin.yPercent}%` }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
          >
            <div className="flex items-center gap-1.5 rounded-full border border-emerald-400/60 bg-slate-950/85 px-2.5 py-1 text-[11px] font-medium text-emerald-300 shadow-lg backdrop-blur-md">
              <span className="h-2 w-2 animate-ping rounded-full bg-emerald-400" />
              <span>↗ {pin.label}</span>
            </div>
          </div>
        ))}

        {/* Labels */}
        <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-slate-950/80 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md">
          {beforeLabel}
        </span>
        <span className="pointer-events-none absolute top-3 right-3 rounded-full brand-gradient-bg px-3 py-1 text-xs font-semibold text-white shadow">
          {afterLabel}
        </span>

        {/* Divider line + handle */}
        <div
          aria-hidden="true"
          style={{ left: `${position}%` }}
          className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white shadow-[0_0_12px_rgba(255,255,255,0.85)]"
        >
          <div className="absolute top-1/2 left-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/60 bg-slate-950/90 text-white shadow-xl">
            <MoveHorizontal className="h-4 w-4" />
          </div>
        </div>

        {/* Accessible range control overlay */}
        <input
          type="range"
          min={5}
          max={95}
          value={position}
          onChange={(e) => setPosition(Number(e.target.value))}
          aria-label="Compare before and after photo slider"
          className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
        />
      </div>
    </div>
  );
}
