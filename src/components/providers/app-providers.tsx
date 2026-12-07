"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { MotionConfig } from "framer-motion";
import Lenis from "lenis";
import type { Locale } from "@/lib/constants";
import { getDictionary, type Dictionary } from "@/lib/i18n/dictionaries";

type Theme = "dark" | "light";

interface AppContextValue {
  theme: Theme;
  toggleTheme: () => void;
  locale: Locale;
  setLocale: (loc: Locale) => void;
  dict: Dictionary;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>("dark");
  const [locale, setLocaleState] = useState<Locale>("en");

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("coach_theme") as Theme | null;
    if (savedTheme === "light" || savedTheme === "dark") {
      setTheme(savedTheme);
      document.documentElement.classList.toggle("light", savedTheme === "light");
    }

    const savedLocale = window.localStorage.getItem("coach_locale") as Locale | null;
    if (savedLocale === "en" || savedLocale === "hi") {
      setLocaleState(savedLocale);
    }
  }, []);

  // Lenis smooth scrolling respecting prefers-reduced-motion
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const lenis = new Lenis({
      duration: 1.05,
      smoothWheel: true,
      touchMultiplier: 1.5,
    });

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => {
      const next: Theme = prev === "dark" ? "light" : "dark";
      window.localStorage.setItem("coach_theme", next);
      document.documentElement.classList.toggle("light", next === "light");
      return next;
    });
  };

  const setLocale = (loc: Locale) => {
    setLocaleState(loc);
    window.localStorage.setItem("coach_locale", loc);
  };

  const value = useMemo<AppContextValue>(
    () => ({
      theme,
      toggleTheme,
      locale,
      setLocale,
      dict: getDictionary(locale),
    }),
    [theme, locale],
  );

  return (
    <AppContext.Provider value={value}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </AppContext.Provider>
  );
}

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useAppContext must be used inside AppProviders");
  }
  return ctx;
}
