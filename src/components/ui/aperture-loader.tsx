"use client";

import React from "react";
import { motion } from "framer-motion";

/**
 * Custom SVG camera aperture "thinking" indicator used during Gemini frame analysis.
 */
export function ApertureLoader({ label = "Analyzing frame..." }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center gap-3 py-6"
    >
      <motion.svg
        width="56"
        height="56"
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        animate={{ rotate: 360 }}
        transition={{ duration: 4.5, repeat: Infinity, ease: "linear" }}
      >
        <defs>
          <linearGradient
            id="apertureGrad"
            x1="0"
            y1="0"
            x2="64"
            y2="64"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#ff6b6b" />
            <stop offset="50%" stopColor="#8b5cf6" />
            <stop offset="100%" stopColor="#3b82f6" />
          </linearGradient>
        </defs>
        <circle
          cx="32"
          cy="32"
          r="28"
          stroke="url(#apertureGrad)"
          strokeWidth="2.5"
          strokeDasharray="8 5"
        />
        <motion.circle
          cx="32"
          cy="32"
          r="12"
          stroke="url(#apertureGrad)"
          strokeWidth="2.5"
          animate={{ r: [9, 15, 9] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
        />
        <path
          d="M32 6 L40 24 M58 32 L40 40 M32 58 L24 40 M6 32 L24 24"
          stroke="url(#apertureGrad)"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </motion.svg>
      <span className="text-xs font-medium tracking-wide text-[var(--text-secondary)]">
        {label}
      </span>
    </div>
  );
}
