import React from "react";
import { Sparkles } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { CoachStudio } from "@/features/coach/coach-studio";

export default function DemoPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main id="main-content" className="pb-safe flex-1">
        <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-500/35 bg-violet-500/10 px-4 py-3 text-xs">
            <span className="inline-flex items-center gap-2 font-semibold text-violet-200">
              <Sparkles className="h-4 w-4 text-[var(--accent-coral)]" aria-hidden="true" />
              Guided Judge Demo Mode — Zero API Key Needed. Pick any sample or click &ldquo;Simulate
              Improved Retake&rdquo;.
            </span>
          </div>
        </div>
        <CoachStudio initialDemoSample />
      </main>
      <Footer />
    </div>
  );
}
