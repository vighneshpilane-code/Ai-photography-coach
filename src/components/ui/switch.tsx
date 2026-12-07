"use client";

import React from "react";
import { motion } from "framer-motion";
import { SPRINGS } from "@/lib/motion/tokens";
import { twMerge } from "tailwind-merge";

interface SwitchProps {
  id: string;
  checked: boolean;
  onCheckedChange: (next: boolean) => void;
  label: string;
  description?: string;
}

export function Switch({ id, checked, onCheckedChange, label, description }: SwitchProps) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-white/[0.02] p-4">
      <div className="space-y-1">
        <label
          htmlFor={id}
          className="block cursor-pointer text-sm font-semibold text-[var(--text-primary)]"
        >
          {label}
        </label>
        {description ? (
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{description}</p>
        ) : null}
      </div>

      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onCheckedChange(!checked)}
        className={twMerge(
          "relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border p-0.5 transition-colors",
          checked
            ? "brand-gradient-bg border-transparent"
            : "border-[var(--border-strong)] bg-slate-800/70",
        )}
      >
        <motion.span
          layout
          transition={SPRINGS.snappy}
          className={twMerge(
            "inline-block h-5 w-5 rounded-full bg-white shadow-sm",
            checked ? "translate-x-5" : "translate-x-0",
          )}
        />
      </button>
    </div>
  );
}
