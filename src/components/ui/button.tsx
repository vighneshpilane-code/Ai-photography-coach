"use client";

import React, { useRef, useState } from "react";
import { twMerge } from "tailwind-merge";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "glass" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  magnetic?: boolean;
}

const VARIANT_CLASSES: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary:
    "brand-gradient-bg text-white shadow-[0_10px_30px_-8px_rgba(139,92,246,0.55)] hover:brightness-110",
  secondary:
    "bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-strong)] hover:border-[var(--accent-violet)]",
  glass: "glass-card text-[var(--text-primary)] hover:border-[var(--accent-coral)]",
  ghost:
    "bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/5",
  danger: "bg-rose-600 text-white hover:bg-rose-500 shadow-[0_8px_24px_-6px_rgba(225,29,72,0.5)]",
};

const SIZE_CLASSES: Record<NonNullable<ButtonProps["size"]>, string> = {
  sm: "min-h-[40px] px-3.5 py-2 text-xs rounded-xl",
  md: "min-h-[44px] px-5 py-2.5 text-sm rounded-xl",
  lg: "min-h-[52px] px-7 py-3.5 text-base rounded-2xl",
};

export function Button({
  className,
  variant = "primary",
  size = "md",
  magnetic = false,
  children,
  onMouseMove,
  onMouseLeave,
  ...props
}: ButtonProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (magnetic && ref.current && window.matchMedia("(pointer: fine)").matches) {
      const rect = ref.current.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.16;
      const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.16;
      setOffset({ x: dx, y: dy });
    }
    onMouseMove?.(e);
  };

  const handleMouseLeave = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (magnetic) setOffset({ x: 0, y: 0 });
    onMouseLeave?.(e);
  };

  return (
    <button
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={magnetic ? { transform: `translate3d(${offset.x}px, ${offset.y}px, 0)` } : undefined}
      className={twMerge(
        "inline-flex cursor-pointer items-center justify-center gap-2 font-semibold transition-transform duration-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
