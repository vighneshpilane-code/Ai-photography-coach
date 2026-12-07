"use client";

import React, { useEffect, useRef, useState } from "react";
import { useInView } from "framer-motion";

interface StatItem {
  target: number;
  suffix: string;
  label: string;
  detail: string;
}

const STATS: StatItem[] = [
  { target: 60, suffix: "fps", label: "On-Device HUD", detail: "Zero React re-renders per frame" },
  { target: 5, suffix: "s", label: "Actionable Fixes", detail: "Max 3 prioritized physical cues" },
  { target: 0, suffix: " KB", label: "Server Storage", detail: "EXIF stripped, RAM-only proxy" },
  { target: 100, suffix: "%", label: "Red-Team Safety", detail: "32/32 evals pass appearance filter" },
];

function CountUpNumber({ target, suffix, active }: { target: number; suffix: string; active: boolean }) {
  const [val, setVal] = useState(target);

  useEffect(() => {
    if (!active || target === 0) {
      setVal(target);
      return;
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setVal(target);
      return;
    }

    let rafId = 0;
    const duration = 550;
    const start = performance.now();

    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setVal(Math.round(target * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [active, target]);

  return (
    <span className="font-display text-3xl font-bold brand-gradient-text sm:text-4xl">
      {val}
      {suffix}
    </span>
  );
}

export function StatsCountUp() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.35 });

  return (
    <section ref={ref} aria-label="Performance and privacy metrics" className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {STATS.map((stat) => (
          <div
            key={stat.label}
            className="glass-card rounded-2xl p-5 text-center transition hover:border-[var(--accent-violet)]/40"
          >
            <CountUpNumber target={stat.target} suffix={stat.suffix} active={inView} />
            <div className="mt-1 font-display text-sm font-bold text-[var(--text-primary)]">
              {stat.label}
            </div>
            <div className="mt-0.5 text-xs text-[var(--text-muted)]">{stat.detail}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
