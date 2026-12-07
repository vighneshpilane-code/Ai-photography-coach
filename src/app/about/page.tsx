import React from "react";
import Link from "next/link";
import { Aperture, Award, Cpu, Shield, Sparkles } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main id="main-content" className="mx-auto max-w-5xl flex-1 px-4 py-14 sm:px-6">
        <div className="space-y-4">
          <span className="inline-flex items-center gap-2 rounded-full bg-violet-500/15 px-3 py-1 text-xs font-semibold text-violet-300">
            <Award className="h-3.5 w-3.5" aria-hidden="true" />
            Google for Developers × PromptWars × HackAegis
          </span>
          <h1 className="text-section font-bold">
            Built for Problem Statement 1: Real-Time AI Personal Photography Coach
          </h1>
          <p className="max-w-3xl text-base leading-relaxed text-[var(--text-secondary)]">
            Everyday photographers shouldn&apos;t need years of studio training—or risk uploading
            private moments to cloud servers—just to nail lighting, posture, and composition.
            PhotoCoach.AI pairs deterministic on-device computer vision with Gemini 2.5 Flash
            structured coaching.
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          <div className="glass-card rounded-2xl p-6">
            <Cpu className="h-5 w-5 text-[var(--accent-coral)]" aria-hidden="true" />
            <h2 className="font-display mt-3 text-base font-bold">Hybrid Edge + Cloud</h2>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              MediaPipe Pose & Face Landmarker plus Rec. 709 histogram math deliver 60fps HUD
              overlays with zero network dependency.
            </p>
          </div>
          <div className="glass-card rounded-2xl p-6">
            <Sparkles className="h-5 w-5 text-[var(--accent-violet)]" aria-hidden="true" />
            <h2 className="font-display mt-3 text-base font-bold">Modular Prompting</h2>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              A two-stage Scene Router + specialized task prompt pipeline with self-critique and
              32-case automated evals (`/prompts`).
            </p>
          </div>
          <div className="glass-card rounded-2xl p-6">
            <Shield className="h-5 w-5 text-emerald-400" aria-hidden="true" />
            <h2 className="font-display mt-3 text-base font-bold">Ethical by Construction</h2>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              Strict safety filters block appearance judgment and prompt injection while scoring
              Before/After shots purely on photo craft.
            </p>
          </div>
        </div>

        <div className="glass-card-gradient mt-10 flex flex-col items-start justify-between gap-6 rounded-3xl p-8 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="brand-gradient-bg flex h-12 w-12 items-center justify-center rounded-2xl text-white">
              <Aperture className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold">Try the interactive coaching loop</h2>
              <p className="text-sm text-[var(--text-secondary)]">
                Zero setup required in Demo Mode—test backlight, noon glare, food, and Before/After.
              </p>
            </div>
          </div>
          <div className="flex gap-3">
            <Link href="/demo">
              <Button variant="secondary">Open Live Demo</Button>
            </Link>
            <Link href="/app">
              <Button>Launch Studio</Button>
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
