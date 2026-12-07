"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ShieldCheck, SlidersHorizontal, Camera, Sparkles } from "lucide-react";

const STEPS = [
  {
    step: "01",
    title: "Granular Privacy Consent",
    desc: "Choose camera, optional mic, and whether downscaled EXIF-stripped frames ever reach Gemini—or stay 100% offline on-device.",
    badge: "Zero Server Storage",
    icon: ShieldCheck,
    previewImg: "/samples/portrait-backlight-before.svg",
    overlayText: "EXIF & GPS Stripped • Consent Verified",
  },
  {
    step: "02",
    title: "20-Second Style DNA",
    desc: "Pick Beginner plain-English cues or Pro EV/ISO/aperture guidance, plus your visual aesthetic saved only in local IndexedDB.",
    badge: "Personalized",
    icon: SlidersHorizontal,
    previewImg: "/samples/food-flatlay.svg",
    overlayText: "Style DNA: Cinematic • Smartphone",
  },
  {
    step: "03",
    title: "60fps Viewfinder HUD + AI",
    desc: "MediaPipe pose skeleton, rule-of-thirds, horizon tilt, and backlight math update at 60fps while Gemini coaches top 3 fixes.",
    badge: "Not a Chatbot",
    icon: Camera,
    previewImg: "/samples/harsh-noon-street.svg",
    overlayText: "Action: Step 2 paces into open shade",
  },
  {
    step: "04",
    title: "Retake & Before/After Delta",
    desc: "Re-shoot with one tap and see objective technical craft gains across lighting, horizon, and framing—never an appearance score.",
    badge: "+22 pts Technical Craft",
    icon: Sparkles,
    previewImg: "/samples/portrait-backlight-after.svg",
    overlayText: "Lighting +14 pts • Horizon 0.0°",
  },
];

export function HowItWorksTimeline() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || !sectionRef.current) return;

    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>(".how-step-card");
      cards.forEach((card, idx) => {
        ScrollTrigger.create({
          trigger: card,
          start: "top center",
          end: "bottom center",
          onEnter: () => setActiveIndex(idx),
          onEnterBack: () => setActiveIndex(idx),
        });
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const current = STEPS[activeIndex] ?? STEPS[0]!;

  return (
    <section ref={sectionRef} className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
      <div className="mb-12 max-w-2xl">
        <span className="text-xs font-semibold tracking-widest text-[var(--accent-coral)] uppercase">
          How It Works
        </span>
        <h2 className="text-section mt-2 font-bold">
          From shaky snapshot to intentional shot in four fast beats
        </h2>
      </div>

      <div className="grid gap-10 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-6">
          {STEPS.map((item, idx) => {
            const Icon = item.icon;
            const isActive = idx === activeIndex;
            return (
              <button
                key={item.step}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`how-step-card w-full cursor-pointer rounded-2xl border p-5 text-left transition-all ${
                  isActive
                    ? "glass-card-gradient border-transparent"
                    : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 opacity-75 hover:opacity-100"
                }`}
              >
                <div className="flex items-start gap-4">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      isActive
                        ? "brand-gradient-bg text-white"
                        : "bg-white/5 text-[var(--text-secondary)]"
                    }`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-[var(--accent-violet)]">
                        {item.step}
                      </span>
                      <h3 className="font-display text-base font-bold">{item.title}</h3>
                    </div>
                    <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                      {item.desc}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Sticky visual stage */}
        <div className="lg:col-span-6">
          <div className="glass-card-gradient sticky top-24 overflow-hidden rounded-3xl p-4">
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-slate-950">
              <img
                src={current.previewImg}
                alt={current.title}
                className="h-full w-full object-cover transition-opacity duration-300"
              />
              <div className="absolute top-3 left-3 rounded-full bg-slate-950/80 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md">
                Step {current.step} • {current.badge}
              </div>
              <div className="absolute inset-x-3 bottom-3 rounded-xl border border-white/15 bg-slate-950/85 px-4 py-3 text-xs font-medium text-emerald-300 backdrop-blur-md">
                {current.overlayText}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
