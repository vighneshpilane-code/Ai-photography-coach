"use client";

import React, { Suspense, lazy, useEffect, useState } from "react";
import { Aperture } from "lucide-react";

const Lottie = lazy(() => import("lottie-react"));

// Minimal lightweight Lottie vector animation of an aperture/focus ring pulse
const SHUTTER_LOTTIE_JSON = {
  v: "5.7.4",
  fr: 30,
  ip: 0,
  op: 60,
  w: 64,
  h: 64,
  nm: "ShutterPulse",
  ddd: 0,
  assets: [],
  layers: [
    {
      ddd: 0,
      ind: 1,
      ty: 4,
      nm: "Ring",
      sr: 1,
      ks: {
        o: {
          a: 1,
          k: [
            { t: 0, s: [45], e: [100] },
            { t: 30, s: [100], e: [45] },
            { t: 60, s: [45] },
          ],
        },
        r: {
          a: 1,
          k: [
            { t: 0, s: [0], e: [180] },
            { t: 60, s: [180] },
          ],
        },
        p: { a: 0, k: [32, 32, 0] },
        a: { a: 0, k: [0, 0, 0] },
        s: {
          a: 1,
          k: [
            { t: 0, s: [88, 88, 100], e: [104, 104, 100] },
            { t: 30, s: [104, 104, 100], e: [88, 88, 100] },
            { t: 60, s: [88, 88, 100] },
          ],
        },
      },
      shapes: [
        {
          ty: "el",
          p: { a: 0, k: [0, 0] },
          s: { a: 0, k: [40, 40] },
        },
        {
          ty: "st",
          c: { a: 0, k: [1, 0.478, 0.42, 1] },
          o: { a: 0, k: 100 },
          w: { a: 0, k: 3 },
          d: [{ n: "d", nm: "dash", v: { a: 0, k: 10 } }],
        },
      ],
      ip: 0,
      op: 60,
      st: 0,
    },
  ],
};

export function LottieShutterBadge() {
  const [reduced, setReduced] = useState(true);

  useEffect(() => {
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  if (reduced) {
    return <Aperture className="h-4 w-4 text-[var(--accent-coral)]" aria-hidden="true" />;
  }

  return (
    <span className="inline-flex h-5 w-5 items-center justify-center" aria-hidden="true">
      <Suspense fallback={<Aperture className="h-4 w-4 text-[var(--accent-coral)]" />}>
        <Lottie animationData={SHUTTER_LOTTIE_JSON} loop className="h-5 w-5" />
      </Suspense>
    </span>
  );
}
