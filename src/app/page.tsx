"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Camera,
  ChevronDown,
  Compass,
  Eye,
  GraduationCap,
  Layers,
  Lock,
  Play,
  Sliders,
  Sparkles,
  Sun,
  Users,
  Zap,
} from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { HeroViewfinder } from "@/components/landing/hero-viewfinder";
import { HowItWorksTimeline } from "@/components/landing/how-it-works-timeline";
import { BeforeAfterSlider } from "@/components/ui/before-after-slider";
import { Button } from "@/components/ui/button";
import { useAppContext } from "@/components/providers/app-providers";
import { VARIANTS, VIEWPORT_ONCE } from "@/lib/motion/tokens";

const BENTO_FEATURES = [
  {
    icon: Zap,
    title: "Prioritized Top-3 Fixes",
    desc: "Never a wall of chat text. Gemini returns at most 3 high-impact fixes actionable within 5 seconds.",
    span: "md:col-span-2",
  },
  {
    icon: Users,
    title: "Live Pose Skeleton",
    desc: "Situation-aware cues for portraits, couples, groups, food, and street shots via on-device MediaPipe.",
    span: "md:col-span-1",
  },
  {
    icon: Sun,
    title: "Lighting & Backlight Radar",
    desc: "Detects golden hour, harsh noon glare, backlight, and low light with instant turn-or-shade fixes.",
    span: "md:col-span-1",
  },
  {
    icon: Compass,
    title: "60fps Horizon & Thirds HUD",
    desc: "DeviceOrientation level bar, headroom meter, and rule-of-thirds / golden-ratio grid drawn on canvas.",
    span: "md:col-span-2",
  },
  {
    icon: Sliders,
    title: "Beginner & Pro Modes",
    desc: "Toggle plain-English physical cues or full ISO, aperture, shutter, EV, and focal-length settings.",
    span: "md:col-span-1",
  },
  {
    icon: GraduationCap,
    title: "Learn-Why Expander",
    desc: "Every suggestion includes a 2-sentence 'Why?' card teaching optical & lighting fundamentals.",
    span: "md:col-span-1",
  },
  {
    icon: Layers,
    title: "Objective Before / After",
    desc: "Re-shoot and compare framing, horizon, and lighting gains—never an attractiveness or beauty score.",
    span: "md:col-span-1",
  },
];

const TECH_STACK = [
  "Gemini 2.5 Flash",
  "MediaPipe Pose & Face",
  "Next.js 15 App Router",
  "TypeScript Strict",
  "Zod Schema Contracts",
  "Framer Motion",
  "GSAP ScrollTrigger",
  "React Three Fiber",
  "Web Speech API",
  "IndexedDB Local Only",
];

const FAQS = [
  {
    q: "Are my photos ever stored or used to train AI models?",
    a: "No. Server API routes are 100% stateless, process frames strictly in memory, log zero image bytes, and strip EXIF/GPS metadata client-side before upload. You can also turn AI off completely and use on-device MediaPipe + CV math offline.",
  },
  {
    q: "Does it rate faces, skin, or attractiveness?",
    a: "Never. Both the system prompt, Zod schema allowlist, and post-response safety filter strictly forbid appearance, body, skin, age, or beauty commentary. Every score and tip measures lighting, framing, horizon, and pose geometry.",
  },
  {
    q: "Can judges test it right now without a Gemini API key?",
    a: "Yes! Visit /demo or click 'Try No-Key Demo'. Built-in sample photography scenes and deterministic on-device CV + coaching work immediately with zero setup.",
  },
  {
    q: "How does it avoid feeling like a slow chatbot?",
    a: "On-device vision runs at 60fps on canvas with zero network latency, while cloud Gemini coaching is throttled, structured into max-3 5-second actions, and backed by optional voice guidance.",
  },
];

export default function LandingPage() {
  const { dict } = useAppContext();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main id="main-content" className="flex-1">
        {/* HERO SECTION */}
        <section className="mx-auto max-w-7xl px-4 pt-12 pb-20 sm:px-6 lg:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <motion.div
              variants={VARIANTS.staggerContainer}
              initial="hidden"
              animate="visible"
              className="space-y-6 lg:col-span-6"
            >
              <motion.div
                variants={VARIANTS.slideUp}
                className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)]"
              >
                <Sparkles className="h-3.5 w-3.5 text-[var(--accent-coral)]" aria-hidden="true" />
                {dict.hero.badge}
              </motion.div>

              <motion.h1 variants={VARIANTS.slideUp} className="text-hero font-bold tracking-tight">
                <span className="block">{dict.hero.titleLine1}</span>
                <span className="brand-gradient-text block">{dict.hero.titleLine2}</span>
              </motion.h1>

              <motion.p
                variants={VARIANTS.slideUp}
                className="max-w-xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg"
              >
                {dict.hero.subtitle}
              </motion.p>

              <motion.div
                variants={VARIANTS.slideUp}
                className="flex flex-wrap items-center gap-3.5"
              >
                <Link href="/app">
                  <Button size="lg" magnetic>
                    <Camera className="h-5 w-5" aria-hidden="true" />
                    {dict.hero.primaryCta}
                  </Button>
                </Link>
                <Link href="/demo">
                  <Button size="lg" variant="glass" magnetic>
                    <Play className="h-4 w-4" aria-hidden="true" />
                    {dict.hero.secondaryCta}
                  </Button>
                </Link>
              </motion.div>

              <motion.div
                variants={VARIANTS.fadeIn}
                className="flex items-center gap-2 text-xs text-emerald-400"
              >
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{dict.hero.privacyNote}</span>
              </motion.div>
            </motion.div>

            <div className="lg:col-span-6">
              <HeroViewfinder />
            </div>
          </div>
        </section>

        {/* TECH STACK MARQUEE */}
        <section
          aria-label="Technology stack"
          className="overflow-hidden border-y border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 py-4"
        >
          <div className="marquee-track gap-8 text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            {[...TECH_STACK, ...TECH_STACK].map((item, i) => (
              <span key={`${item}-${i}`} className="inline-flex items-center gap-3 px-4">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-violet)]" />
                {item}
              </span>
            ))}
          </div>
        </section>

        {/* PROBLEM -> SOLUTION */}
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
          <div className="grid gap-6 md:grid-cols-2">
            <motion.div
              variants={VARIANTS.slideUp}
              initial="hidden"
              whileInView="visible"
              viewport={VIEWPORT_ONCE}
              className="glass-card rounded-3xl p-8"
            >
              <span className="text-xs font-semibold tracking-widest text-rose-400 uppercase">
                The Problem
              </span>
              <h2 className="font-display mt-2 text-2xl font-bold">
                Great moments ruined by invisible lighting & framing traps
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                Most people only discover backlight shadows, tilted horizons, or awkward headroom{" "}
                <em>after</em> leaving the location. Generic AI chatbots force you to stop, upload,
                type prompts, and read long essays.
              </p>
            </motion.div>

            <motion.div
              variants={VARIANTS.slideUp}
              initial="hidden"
              whileInView="visible"
              viewport={VIEWPORT_ONCE}
              className="glass-card-gradient rounded-3xl p-8"
            >
              <span className="text-xs font-semibold tracking-widest text-emerald-400 uppercase">
                The Solution
              </span>
              <h2 className="font-display mt-2 text-2xl font-bold">
                An active viewfinder director that teaches as you shoot
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                Zero-latency on-device MediaPipe + pixel telemetry guide your framing at 60fps,
                while Gemini 2.5 Flash delivers max-3 prioritized 5-second fixes and objective
                Before/After verification.
              </p>
            </motion.div>
          </div>
        </section>

        {/* BENTO FEATURE SHOWCASE */}
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <div className="mb-10 max-w-2xl">
            <span className="text-xs font-semibold tracking-widest text-[var(--accent-violet)] uppercase">
              Capabilities
            </span>
            <h2 className="text-section mt-2 font-bold">
              Every pillar of photography, coached in real time
            </h2>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {BENTO_FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <motion.div
                  key={feat.title}
                  variants={VARIANTS.slideUp}
                  initial="hidden"
                  whileInView="visible"
                  viewport={VIEWPORT_ONCE}
                  className={`glass-card rounded-2xl p-6 transition hover:border-[var(--accent-violet)]/50 ${feat.span}`}
                >
                  <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-white/5 text-[var(--accent-coral)]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-lg font-bold">{feat.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {feat.desc}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* HOW IT WORKS GSAP SCROLL STORYTELLING */}
        <HowItWorksTimeline />

        {/* INTERACTIVE BEFORE/AFTER SHOWCASE */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="glass-card-gradient grid items-center gap-8 rounded-3xl p-6 sm:p-10 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-5">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-widest text-emerald-400 uppercase">
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                Before & After Loop
              </span>
              <h2 className="font-display text-2xl font-bold sm:text-3xl">
                Drag to inspect real-time retake gains
              </h2>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                Turning 45° toward the window, trimming ceiling headroom, and leveling the horizon
                lifted this frame from <strong>62/100</strong> to <strong>91/100</strong> on pure
                technical craft.
              </p>
              <div className="flex flex-wrap gap-2 pt-2 text-xs">
                <span className="rounded-full bg-emerald-500/15 px-3 py-1 font-medium text-emerald-300">
                  +14 pts Lighting Balance
                </span>
                <span className="rounded-full bg-violet-500/15 px-3 py-1 font-medium text-violet-300">
                  +9 pts Thirds & Headroom
                </span>
              </div>
              <div className="pt-2">
                <Link href="/demo">
                  <Button variant="secondary" size="md">
                    Try This Pair in Demo
                  </Button>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <BeforeAfterSlider
                beforeSrc="/samples/portrait-backlight-before.svg"
                afterSrc="/samples/portrait-backlight-after.svg"
                callouts={[
                  { xPercent: 32, yPercent: 32, label: "Eyes on upper third" },
                  { xPercent: 68, yPercent: 52, label: "45° soft window wrap" },
                ]}
              />
            </div>
          </div>
        </section>

        {/* FAQ ACCORDION */}
        <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
          <h2 className="text-section mb-8 text-center font-bold">Frequently Asked Questions</h2>
          <div className="space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="glass-card rounded-2xl">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 p-5 text-left"
                  >
                    <span className="font-display text-base font-semibold">{item.q}</span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-[var(--text-secondary)] transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen ? (
                    <div className="border-t border-[var(--border-subtle)] px-5 pt-3 pb-5 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {item.a}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="mx-auto max-w-5xl px-4 pt-6 pb-24 text-center sm:px-6">
          <div className="glass-card-gradient rounded-3xl px-6 py-12 sm:px-12">
            <h2 className="text-section font-bold">Ready to frame your next story?</h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-[var(--text-secondary)] sm:text-base">
              Launch the live viewfinder studio with your camera, upload a shot, or explore the
              instant zero-key demo.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-4">
              <Link href="/app">
                <Button size="lg" magnetic>
                  Open Coach Studio
                </Button>
              </Link>
              <Link href="/privacy">
                <Button size="lg" variant="secondary">
                  Inspect Privacy Model
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
