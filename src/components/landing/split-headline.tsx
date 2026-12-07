"use client";

import React from "react";
import { motion } from "framer-motion";
import { EASINGS } from "@/lib/motion/tokens";

interface SplitHeadlineProps {
  text: string;
  className?: string;
  gradient?: boolean;
}

/**
 * Word-level transform/opacity split reveal for display headlines.
 */
export function SplitHeadline({ text, className = "", gradient = false }: SplitHeadlineProps) {
  const words = text.split(" ");

  return (
    <span className={`inline-flex flex-wrap gap-x-[0.26em] ${className}`}>
      {words.map((word, idx) => (
        <motion.span
          key={`${word}-${idx}`}
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.42,
            delay: idx * 0.055,
            ease: EASINGS.entrance,
          }}
          className={gradient ? "brand-gradient-text inline-block" : "inline-block"}
        >
          {word}
        </motion.span>
      ))}
    </span>
  );
}
