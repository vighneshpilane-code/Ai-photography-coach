"use client";

import React, { useState } from "react";
import { MoveHorizontal } from "lucide-react";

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
}

export function BeforeAfterSlider({
  beforeSrc,
  afterSrc,
  beforeAlt = "Original photo before coaching",
  afterAlt = "Retake photo after coaching",
  beforeLabel = "Before",
  afterLabel = "After Coach",
  callouts = [],
}: BeforeAfterSliderProps) {
  const [position, setPosition] = useState(52);

  return (
    <div className="space-y-3">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-black/40 select-none">
        {/* After image (full base layer) */}
        <img
          src={afterSrc}
          alt={afterAlt}
          className="h-full w-full object-cover"
          draggable={false}
        />

        {/* Before image clipped to slider position */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
        >
          <img
            src={beforeSrc}
            alt={beforeAlt}
            className="h-full w-full object-cover"
            draggable={false}
          />
        </div>

        {/* Improvement callout pins (visible on the After side) */}
        {callouts.map((pin) => (
          <div
            key={pin.label}
            style={{ left: `${pin.xPercent}%`, top: `${pin.yPercent}%` }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
          >
            <div className="flex items-center gap-1.5 rounded-full border border-emerald-400/60 bg-slate-950/85 px-2.5 py-1 text-[11px] font-medium text-emerald-300 shadow-lg backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              {pin.label}
            </div>
          </div>
        ))}

        {/* Labels */}
        <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-slate-950/75 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md">
          {beforeLabel}
        </span>
        <span className="brand-gradient-bg pointer-events-none absolute top-3 right-3 rounded-full px-3 py-1 text-xs font-semibold text-white shadow">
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
