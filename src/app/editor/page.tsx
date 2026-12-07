import React from "react";
import { Sparkles } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { CreativeSuite } from "@/features/editor/creative-suite";

export default function EditorPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 pb-safe">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-[var(--accent-coral)] uppercase">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              On-Device Creative Lab
            </span>
            <h1 className="font-display text-2xl font-bold sm:text-3xl">
              Photo Editor &amp; 60fps Photo Animator
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Fine-tune exposure, 35mm film looks, and horizon tilt—then animate your shot with
              light leaks, bokeh, or Ken Burns motion and export `.webm` locally.
            </p>
          </div>
        </div>

        <CreativeSuite />
      </main>
      <Footer />
    </div>
  );
}
