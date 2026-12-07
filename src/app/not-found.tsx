import React from "react";
import Link from "next/link";
import { Aperture, ArrowLeft, Camera } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main
        id="main-content"
        className="mx-auto flex max-w-3xl flex-1 flex-col items-center justify-center px-4 py-20 text-center sm:px-6"
      >
        <div className="glass-card-gradient relative w-full rounded-3xl p-8 sm:p-12">
          <div className="pointer-events-none absolute -top-12 left-1/2 h-36 w-56 -translate-x-1/2 lens-flare" />
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl brand-gradient-bg text-white shadow-lg">
            <Aperture className="h-8 w-8" aria-hidden="true" />
          </div>
          <p className="mt-5 font-mono text-xs font-semibold tracking-widest text-[var(--accent-coral)] uppercase">
            Error 404 • Out of Frame
          </p>
          <h1 className="text-section mt-2 font-bold">
            This shot wasn&apos;t in the viewfinder
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[var(--text-secondary)]">
            The route you&apos;re looking for stepped outside our rule-of-thirds grid. Re-frame back
            to the studio or explore our guided no-key demo.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link href="/">
              <Button variant="secondary">
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back Home
              </Button>
            </Link>
            <Link href="/demo">
              <Button>
                <Camera className="h-4 w-4" aria-hidden="true" />
                Try Live Demo
              </Button>
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
