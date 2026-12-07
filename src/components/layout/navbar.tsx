"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Aperture, Globe, KeyRound, LogOut, Menu, Moon, Sun, X } from "lucide-react";
import { useAppContext } from "@/components/providers/app-providers";
import { Button } from "@/components/ui/button";
import { clearAuthSession, loadAuthSession, type AuthSession } from "@/lib/auth/client-session";
import { twMerge } from "tailwind-merge";

export function Navbar() {
  const pathname = usePathname();
  const { theme, toggleTheme, locale, setLocale, dict } = useAppContext();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [authSession, setAuthSession] = useState<AuthSession | null>(null);

  useEffect(() => {
    const sync = () => setAuthSession(loadAuthSession());
    sync();
    window.addEventListener("photocoach-auth-change", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("photocoach-auth-change", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const navLinks = [
    { href: "/", label: dict.nav.home },
    { href: "/demo", label: dict.nav.demo },
    { href: "/editor", label: "Edit & Animate" },
    { href: "/privacy", label: dict.nav.privacy },
    { href: "/about", label: dict.nav.about },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--border-subtle)] bg-[var(--bg-glass-strong)] backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-sm font-bold tracking-tight text-[var(--text-primary)]"
        >
          <span className="brand-gradient-bg flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-md">
            <Aperture className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="font-display text-base">
            PhotoCoach<span className="brand-gradient-text">.AI</span>
          </span>
        </Link>

        {/* Desktop navigation */}
        <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
          {navLinks.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={twMerge(
                  "rounded-xl px-3.5 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-white/10 text-[var(--text-primary)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setLocale(locale === "en" ? "hi" : "en")}
            aria-label={`Switch language to ${locale === "en" ? "Hindi" : "English"}`}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
            {locale === "en" ? "EN" : "हिं"}
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-subtle)] text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          {authSession ? (
            <div className="hidden items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-medium text-emerald-300 sm:inline-flex">
              <span>{authSession.displayName}</span>
              <button
                type="button"
                aria-label="Sign out"
                onClick={() => clearAuthSession()}
                className="cursor-pointer rounded p-0.5 text-emerald-200 hover:bg-emerald-500/20"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <Link href="/login" className="hidden sm:inline-flex">
              <Button size="sm" variant="glass">
                <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                Sign In
              </Button>
            </Link>
          )}

          <Link href="/app" className="hidden sm:inline-flex">
            <Button size="sm" magnetic>
              {dict.nav.launchCoach}
            </Button>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] text-[var(--text-primary)] md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-4 md:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-2">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="min-h-[44px] rounded-xl px-3 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-white/5"
              >
                {link.label}
              </Link>
            ))}
            <Link href="/login" onClick={() => setMobileOpen(false)}>
              <Button variant="secondary" className="mt-2 w-full">
                {authSession ? `Signed in: ${authSession.displayName}` : "Sign In (OTP)"}
              </Button>
            </Link>
            <Link href="/app" onClick={() => setMobileOpen(false)}>
              <Button className="mt-2 w-full">{dict.nav.launchCoach}</Button>
            </Link>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
