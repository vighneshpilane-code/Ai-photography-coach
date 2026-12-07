import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AppProviders } from "@/components/providers/app-providers";
import { CoachingPanel } from "./coaching-panel";
import { ConsentGate } from "@/features/privacy/consent-gate";
import { DEFAULT_CONSENT, DEFAULT_PROFILE } from "@/lib/storage/indexeddb";
import type { CoachingResponse } from "@/lib/safety/schemas";

const MOCK_COACHING: CoachingResponse = {
  sceneType: "portrait",
  confidence: 0.92,
  needsReframe: false,
  issues: [
    {
      category: "lighting",
      severity: "critical",
      tip: "Bright window behind the subject.",
      action: "Turn 45° toward the window.",
      why: "Side-lighting wraps gently across the scene without washing out highlights.",
    },
  ],
  topAction: "Turn 45° toward the window.",
  positives: ["Steady horizon"],
  proSettings: {
    iso: "ISO 200",
    aperture: "f/2.0",
    shutter: "1/250s",
    ev: "+0.3 EV",
    focalLength: "50mm",
  },
  safetyFlags: [],
  source: "gemini",
  promptVersion: "1.2.0",
};

describe("CoachingPanel & ConsentGate UI", () => {
  it("renders coaching tips, toggles Why expander, and displays Pro settings", () => {
    const onTogglePro = vi.fn();
    const onToggleVoice = vi.fn();

    render(
      <AppProviders>
        <CoachingPanel
          coaching={MOCK_COACHING}
          isLoading={false}
          profile={{ ...DEFAULT_PROFILE, skillLevel: "pro" }}
          onToggleProMode={onTogglePro}
          onToggleVoice={onToggleVoice}
        />
      </AppProviders>,
    );

    expect(screen.getAllByText(/Turn 45° toward the window/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("ISO 200")).toBeInTheDocument();

    const whyBtn = screen.getByRole("button", { name: /why this works/i });
    fireEvent.click(whyBtn);
    fireEvent.click(whyBtn);
    expect(screen.getByText(/Side-lighting wraps gently/i)).toBeInTheDocument();
  });

  it("renders ConsentGate toggles and AI-off private badge", () => {
    const onChange = vi.fn();
    const onContinue = vi.fn();
    const onDeleteAll = vi.fn();

    render(
      <AppProviders>
        <ConsentGate
          consent={DEFAULT_CONSENT}
          onChange={onChange}
          onContinue={onContinue}
          onDeleteAll={onDeleteAll}
        />
      </AppProviders>,
    );

    expect(screen.getByText(/On-Device Only Mode/i)).toBeInTheDocument();
    const camSwitch = screen.getByRole("switch", { name: /Camera Access/i });
    fireEvent.click(camSwitch);
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ cameraAllowed: true }));

    fireEvent.click(screen.getByRole("switch", { name: /Microphone/i }));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ microphoneAllowed: true }));

    fireEvent.click(screen.getByRole("switch", { name: /Send Downscaled Frame/i }));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ sendFramesToAi: true }));

    fireEvent.click(screen.getByRole("button", { name: /Continue to Studio/i }));
    expect(onContinue).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole("button", { name: /Delete Everything/i }));
    expect(onDeleteAll).toHaveBeenCalledOnce();
  });
});
