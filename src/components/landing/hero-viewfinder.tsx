"use client";

import React, { Suspense, lazy, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { Sparkles, Sun, MoveUp } from "lucide-react";
import { CINEMATIC_BLUR_DATA_URL } from "@/lib/images/blur-placeholder";
import { DURATIONS, EASINGS, SPRINGS } from "@/lib/motion/tokens";

const Hero3DAperture = lazy(() =>
  import("./hero-3d-aperture").then((m) => ({ default: m.Hero3DAperture })),
);

export function HeroViewfinder() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;

    const onMove = (e: MouseEvent) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      ) {
        setParallax({ x: 0, y: 0 });
        return;
      }
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      setParallax({ x: nx * 14, y: ny * 14 });
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  return (
    <div ref={containerRef} className="relative mx-auto w-full max-w-xl">
      {/* Subtle lens-flare glow behind viewfinder */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-10 -left-10 -z-10 h-56 w-56 rounded-full lens-flare"
      />

      {/* Floating 3D lens ornament */}
      <div className="pointer-events-none absolute -top-10 -right-8 z-20 hidden h-28 w-28 sm:block">
        <Suspense fallback={null}>
          <Hero3DAperture />
        </Suspense>
      </div>

      {/* Main Viewfinder Card */}
      <motion.div
        style={{
          transform: `translate3d(${parallax.x}px, ${parallax.y}px, 0)`,
        }}
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: DURATIONS.moderate, ease: EASINGS.entrance }}
        className="glass-card-gradient animated-gradient-border relative overflow-hidden rounded-3xl p-3 transition-transform duration-200"
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-slate-950">
          <Image
            src="/images/hero-rooftop.jpg"
            alt="Golden-hour rooftop portrait inside the AI Photography Coach viewfinder"
            width={1200}
            height={900}
            priority
            sizes="(max-width: 1024px) 100vw, 560px"
            placeholder="blur"
            blurDataURL={CINEMATIC_BLUR_DATA_URL}
            className="h-full w-full object-cover"
          />

          {/* Subtle legibility gradient */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/25"
          />

          {/* Rule-of-thirds self-drawing SVG grid + snapping focus box */}
          <svg
            aria-hidden="true"
            viewBox="0 0 400 300"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            <motion.line
              x1="133.3"
              y1="0"
              x2="133.3"
              y2="300"
              stroke="rgba(255,255,255,0.34)"
              strokeWidth="1"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.55, delay: 0.12, ease: "easeOut" }}
            />
            <motion.line
              x1="266.6"
              y1="0"
              x2="266.6"
              y2="300"
              stroke="rgba(255,255,255,0.34)"
              strokeWidth="1"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.55, delay: 0.2, ease: "easeOut" }}
            />
            <motion.line
              x1="0"
              y1="100"
              x2="400"
              y2="100"
              stroke="rgba(255,255,255,0.34)"
              strokeWidth="1"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.55, delay: 0.28, ease: "easeOut" }}
            />
            <motion.line
              x1="0"
              y1="200"
              x2="400"
              y2="200"
              stroke="rgba(255,255,255,0.34)"
              strokeWidth="1"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.55, delay: 0.36, ease: "easeOut" }}
            />

            {/* Snapping Subject Focus Box */}
            <motion.rect
              x="74"
              y="46"
              width="124"
              height="164"
              rx="10"
              fill="none"
              stroke="#10b981"
              strokeWidth="1.5"
              strokeDasharray="6 4"
              initial={{ scale: 1.25, opacity: 0 }}
              animate={{ scale: 1, opacity: 0.9 }}
              transition={{ ...SPRINGS.snappy, delay: 0.25 }}
            />

            {/* Focus Reticle Pulse */}
            <motion.circle
              cx="136"
              cy="106"
              r="18"
              fill="none"
              stroke="#10b981"
              strokeWidth="1.5"
              initial={{ scale: 1.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 0.95 }}
              transition={{ ...SPRINGS.snappy, delay: 0.32 }}
            />
          </svg>

          {/* Animated corner brackets */}
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0, scale: 1.06 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: DURATIONS.normal, ease: EASINGS.entrance }}
            className="pointer-events-none absolute inset-4"
          >
            <span className="absolute top-0 left-0 h-5 w-5 border-t-2 border-l-2 border-[var(--accent-coral)]" />
            <span className="absolute top-0 right-0 h-5 w-5 border-t-2 border-r-2 border-[var(--accent-violet)]" />
            <span className="absolute bottom-0 left-0 h-5 w-5 border-b-2 border-l-2 border-[var(--accent-violet)]" />
            <span className="absolute right-0 bottom-0 h-5 w-5 border-r-2 border-b-2 border-[var(--accent-blue)]" />
          </motion.div>

          {/* Top HUD status pill */}
          <div className="absolute top-3 left-3 flex items-center gap-2 rounded-full bg-slate-950/80 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-md">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
            60fps On-Device HUD • 0.0° Level
          </div>

          {/* Floating Spring Coach-Tip Chips */}
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ ...SPRINGS.snappy, delay: 0.38 }}
            className="absolute right-3 bottom-14 flex items-center gap-2 rounded-xl border border-amber-400/45 bg-slate-950/85 px-3 py-2 text-xs font-medium text-amber-200 shadow-lg backdrop-blur-md"
          >
            <Sun className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            Light is on your left
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ ...SPRINGS.snappy, delay: 0.56 }}
            className="absolute bottom-3 left-3 flex items-center gap-2 rounded-xl border border-emerald-400/45 bg-slate-950/85 px-3 py-2 text-xs font-medium text-emerald-200 shadow-lg backdrop-blur-md"
          >
            <MoveUp className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            Tilt up a little • Eyes on upper third
          </motion.div>
        </div>

        <div className="mt-3 flex items-center justify-between px-2 pb-1 text-xs text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
            <Sparkles className="h-3.5 w-3.5 text-[var(--accent-coral)]" aria-hidden="true" />
            Golden Hour Portrait • 35mm f/2.0
          </span>
          <span>EXIF stripped • 0 KB stored</span>
        </div>
      </motion.div>
    </div>
  );
}
