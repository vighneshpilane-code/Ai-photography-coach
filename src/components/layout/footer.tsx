import React from "react";
import Link from "next/link";
import { Aperture, ShieldCheck } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 py-10">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6">
        <div className="space-y-1.5">
          <div className="font-display flex items-center gap-2 text-sm font-bold">
            <Aperture className="h-4 w-4 text-[var(--accent-coral)]" aria-hidden="true" />
            AI Personal Photography Coach
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            See Your Style. Capture Your Story. Built for Google for Developers × PromptWars ×
            HackAegis.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1.5 text-emerald-400">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Zero Server Image Storage
          </span>
          <Link href="/app" className="hover:text-[var(--text-primary)]">
            Coach Studio
          </Link>
          <Link href="/demo" className="hover:text-[var(--text-primary)]">
            No-Key Demo
          </Link>
          <Link href="/editor" className="hover:text-[var(--text-primary)]">
            Edit &amp; Animate
          </Link>
          <Link href="/privacy" className="hover:text-[var(--text-primary)]">
            Privacy Architecture
          </Link>
          <Link href="/about" className="hover:text-[var(--text-primary)]">
            About & Problem
          </Link>
        </div>
      </div>
    </footer>
  );
}
