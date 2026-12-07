"use client";

import React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode; fallbackTitle?: string },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode; fallbackTitle?: string }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || "Unexpected rendering error.",
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div role="alert" className="glass-card mx-auto my-8 max-w-lg rounded-2xl p-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/15 text-rose-400">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="font-display text-lg font-semibold">
            {this.props.fallbackTitle ?? "Something tripped in the viewfinder"}
          </h2>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">{this.state.message}</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: "" })}
            className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent-violet)] px-4 py-2 text-sm font-medium text-white transition hover:opacity-90"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Recover Studio
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
