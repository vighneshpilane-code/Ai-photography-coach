"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, CheckCircle2, Cpu, EyeOff, Lock, ServerOff, Trash2 } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { SPRINGS } from "@/lib/motion/tokens";
import { deleteAllLocalData } from "@/lib/storage/indexeddb";

export default function PrivacyPage() {
  const [deleted, setDeleted] = useState(false);

  const handleDeleteAll = async () => {
    await deleteAllLocalData();
    setDeleted(true);
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main id="main-content" className="mx-auto max-w-5xl flex-1 px-4 py-14 sm:px-6">
        <div className="space-y-4">
          <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-400">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            Privacy-First Architecture
          </span>
          <h1 className="text-section font-bold">Zero image storage. Full control.</h1>
          <p className="max-w-2xl text-base text-[var(--text-secondary)]">
            Photography happens in intimate, personal spaces. AI Personal Photography Coach is
            engineered from the ground up so raw camera streams stay on your device and server API
            routes remain completely stateless.
          </p>
        </div>

        {/* Visual Data Flow Diagram */}
        <section
          aria-label="Visual data flow"
          className="glass-card-gradient animated-gradient-border mt-10 rounded-3xl p-6 sm:p-8"
        >
          <h2 className="font-display text-lg font-bold">How Your Frame Flows</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-4">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...SPRINGS.gentle, delay: 0.05 }}
              className="rounded-2xl border border-[var(--border-subtle)] bg-white/[0.02] p-4"
            >
              <Cpu className="h-5 w-5 text-[var(--accent-coral)]" aria-hidden="true" />
              <h3 className="mt-3 text-sm font-bold">1. Browser On-Device</h3>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                MediaPipe pose & face detection + luminance histogram run locally at 60fps.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...SPRINGS.gentle, delay: 0.14 }}
              className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-white/[0.02] p-4"
            >
              <div>
                <EyeOff className="h-5 w-5 text-[var(--accent-violet)]" aria-hidden="true" />
                <h3 className="mt-3 text-sm font-bold">2. EXIF Scrub & Resize</h3>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Canvas re-encoding strips GPS, camera serial, and timestamps before optional AI
                  send.
                </p>
              </div>
              <ArrowRight
                className="mt-3 hidden h-4 w-4 text-[var(--text-muted)] md:block"
                aria-hidden="true"
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...SPRINGS.gentle, delay: 0.22 }}
              className="rounded-2xl border border-[var(--border-subtle)] bg-white/[0.02] p-4"
            >
              <ServerOff className="h-5 w-5 text-[var(--accent-blue)]" aria-hidden="true" />
              <h3 className="mt-3 text-sm font-bold">3. Stateless RAM Proxy</h3>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Next.js route validates Zod schema, strips injection, calls Gemini in memory, and
                discards bytes immediately.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...SPRINGS.gentle, delay: 0.3 }}
              className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4"
            >
              <CheckCircle2 className="h-5 w-5 text-emerald-400" aria-hidden="true" />
              <h3 className="mt-3 text-sm font-bold">4. Safety-Filtered Coaching</h3>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Post-response filter rejects any appearance-judgment terms. Preferences stay in your
                IndexedDB only.
              </p>
            </motion.div>
          </div>
        </section>

        {/* Guarantees */}
        <section className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="glass-card rounded-2xl p-6">
            <h2 className="font-display text-base font-bold">What we NEVER do</h2>
            <ul className="mt-3 space-y-2 text-sm text-[var(--text-secondary)]">
              <li>• Never store photos, audio, or embeddings on a server or database.</li>
              <li>• Never log raw base64 frames or user images to console or telemetry.</li>
              <li>• Never rate attractiveness, skin, weight, age, or personal appearance.</li>
              <li>• Never expose your Gemini API key to browser bundles.</li>
            </ul>
          </div>

          <div className="glass-card rounded-2xl p-6">
            <h2 className="font-display text-base font-bold">Erase Local Browser Data</h2>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              Your consent flags and Style DNA live exclusively in your browser&apos;s IndexedDB.
              Wipe everything in one click.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Button variant="danger" onClick={handleDeleteAll}>
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Delete Everything
              </Button>
              {deleted ? (
                <span role="status" className="text-xs font-semibold text-emerald-400">
                  All local consent, profile, and session data wiped.
                </span>
              ) : null}
            </div>
          </div>
        </section>

        <div className="mt-10 flex gap-4">
          <Link href="/app">
            <Button>Return to Coach Studio</Button>
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
