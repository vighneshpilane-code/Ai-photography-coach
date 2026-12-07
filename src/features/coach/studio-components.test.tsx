import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppProviders } from "@/components/providers/app-providers";
import { CameraHudCanvas } from "@/features/capture/camera-hud-canvas";
import { BeforeAfterPanel } from "@/features/coach/before-after-panel";
import { CoachingPanel } from "@/features/coach/coaching-panel";
import { CoachStudio } from "@/features/coach/coach-studio";
import { PayloadInspectorModal } from "@/features/privacy/payload-inspector-modal";
import { OnboardingWizard } from "@/features/profile/onboarding-wizard";
import { DEFAULT_PROFILE } from "@/lib/storage/indexeddb";
import type { BeforeAfterResponse, ClientTelemetry, CoachingResponse } from "@/lib/safety/schemas";

const MOCK_TELEMETRY: ClientTelemetry = {
  meanLuma: 120,
  lumaStdDev: 40,
  clippedHighlightRatio: 0.02,
  crushedShadowRatio: 0.04,
  warmToCoolRatio: 1.05,
  isBacklit: true,
  backlightDelta: -55,
  lightingCondition: "backlight",
  horizonTiltDeg: 3.5,
  headroomRatio: 0.14,
  leadRoomRatio: 0.3,
  thirdsAlignmentScore: 0.72,
  subjectBox: { x: 0.3, y: 0.2, width: 0.35, height: 0.5 },
  detectedPersonCount: 1,
};

const MOCK_COMPARISON: BeforeAfterResponse = {
  objectiveScoreBefore: 64,
  objectiveScoreAfter: 90,
  improvedSummary: "Lighting and horizon improved by +26 pts.",
  deltas: [
    { axis: "lighting", status: "improved", detail: "Foreground balanced." },
    { axis: "horizon", status: "unchanged", detail: "Horizon steady." },
    { axis: "framing", status: "needs_attention", detail: "Trim edge clutter." },
  ],
  unchangedStrengths: ["Sharp focus plane"],
  nextMicroTweak: "Step slightly closer.",
  safetyFlags: [],
  source: "on-device",
};

describe("Studio Feature Components", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("renders OnboardingWizard and updates skill, style, device, Style DNA tags, and goal", () => {
    const onChange = vi.fn();
    const onComplete = vi.fn();

    render(
      <AppProviders>
        <OnboardingWizard profile={DEFAULT_PROFILE} onChange={onChange} onComplete={onComplete} />
      </AppProviders>,
    );

    fireEvent.click(screen.getByRole("button", { name: /Pro \(ISO\/EV\)/i }));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ skillLevel: "pro" }));

    fireEvent.click(screen.getByRole("button", { name: "vibrant" }));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ style: "vibrant" }));

    fireEvent.click(screen.getByRole("button", { name: "DSLR" }));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ deviceType: "dslr" }));

    fireEvent.click(screen.getByRole("button", { name: "Bold Contrast" }));
    expect(onChange).toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/Primary Goal/i), {
      target: { value: "Golden hour portraits" },
    });
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ goal: "Golden hour portraits" }),
    );

    fireEvent.click(screen.getByRole("button", { name: /Enter Viewfinder/i }));
    expect(onComplete).toHaveBeenCalledOnce();
  });

  it("renders BeforeAfterPanel with score delta and slider", () => {
    const onReset = vi.fn();
    render(
      <AppProviders>
        <BeforeAfterPanel
          beforeSrc="/samples/portrait-backlight-before.svg"
          afterSrc="/samples/portrait-backlight-after.svg"
          comparison={MOCK_COMPARISON}
          onResetLoop={onReset}
        />
      </AppProviders>,
    );

    expect(screen.getByText(/Lighting and horizon improved/i)).toBeInTheDocument();
    expect(screen.getByText("+26")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Coach Another Shot/i }));
    expect(onReset).toHaveBeenCalledOnce();
  });

  it("renders PayloadInspectorModal when open and closes cleanly", () => {
    const onClose = vi.fn();
    const { rerender } = render(
      <PayloadInspectorModal
        open={false}
        onClose={onClose}
        sendFramesToAi={false}
        imagePayload={null}
        telemetry={MOCK_TELEMETRY}
        profile={DEFAULT_PROFILE}
      />,
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    rerender(
      <PayloadInspectorModal
        open={true}
        onClose={onClose}
        sendFramesToAi={true}
        imagePayload={{
          base64: "abcd1234abcd1234",
          mimeType: "image/jpeg",
          width: 640,
          height: 480,
          exifStripped: true,
        }}
        telemetry={MOCK_TELEMETRY}
        profile={DEFAULT_PROFILE}
      />,
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText(/stateless-gemini-api/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Close payload inspector/i }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("draws CameraHudCanvas overlay frames without throwing", async () => {
    const telemetryRef = { current: MOCK_TELEMETRY };
    const poseRef = {
      current: Array.from({ length: 25 }, () => ({ x: 0.5, y: 0.5, visibility: 0.9 })),
    };

    let rafCalls = 0;
    const rafSpy = vi
      .spyOn(window, "requestAnimationFrame")
      .mockImplementation((cb: FrameRequestCallback) => {
        if (rafCalls < 2) {
          rafCalls++;
          cb(16);
        }
        return rafCalls;
      });
    const cancelSpy = vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});

    const { rerender, unmount } = render(
      <div style={{ width: 640, height: 480 }}>
        <CameraHudCanvas
          gridMode="thirds"
          showPoseSkeleton={true}
          telemetryRef={telemetryRef}
          poseRef={poseRef}
        />
      </div>,
    );

    rerender(
      <div style={{ width: 640, height: 480 }}>
        <CameraHudCanvas
          gridMode="golden"
          showPoseSkeleton={false}
          telemetryRef={telemetryRef}
          poseRef={poseRef}
        />
      </div>,
    );

    unmount();
    rafSpy.mockRestore();
    cancelSpy.mockRestore();
  });

  it("handles CoachingPanel loading, empty, low-confidence reframe, and voice states", () => {
    const speak = vi.fn();
    const cancel = vi.fn();
    Object.defineProperty(window, "speechSynthesis", {
      writable: true,
      value: { speak, cancel },
    });
    globalThis.SpeechSynthesisUtterance = vi
      .fn()
      .mockImplementation((t: string) => ({
        text: t,
      })) as unknown as typeof SpeechSynthesisUtterance;

    const { rerender } = render(
      <AppProviders>
        <CoachingPanel
          coaching={null}
          isLoading={true}
          profile={DEFAULT_PROFILE}
          onToggleProMode={vi.fn()}
          onToggleVoice={vi.fn()}
        />
      </AppProviders>,
    );
    expect(screen.getByRole("status")).toBeInTheDocument();

    rerender(
      <AppProviders>
        <CoachingPanel
          coaching={null}
          isLoading={false}
          profile={DEFAULT_PROFILE}
          onToggleProMode={vi.fn()}
          onToggleVoice={vi.fn()}
        />
      </AppProviders>,
    );
    expect(screen.getByText(/Capture a frame/i)).toBeInTheDocument();

    const reframeCoaching: CoachingResponse = {
      sceneType: "unknown",
      confidence: 0.35,
      needsReframe: true,
      issues: [],
      topAction: "Move into light and steady camera.",
      positives: [],
      safetyFlags: ["appearance_judgment_blocked"],
      source: "on-device",
      promptVersion: "1.2.0",
    };

    rerender(
      <AppProviders>
        <CoachingPanel
          coaching={reframeCoaching}
          isLoading={false}
          profile={{ ...DEFAULT_PROFILE, voiceGuidance: true }}
          onToggleProMode={vi.fn()}
          onToggleVoice={vi.fn()}
        />
      </AppProviders>,
    );

    expect(screen.getByText(/Need a clearer angle/i)).toBeInTheDocument();
    expect(screen.getByText(/Ethical Guardrail Active/i)).toBeInTheDocument();
    expect(speak).toHaveBeenCalled();
  });

  it("runs CoachStudio end-to-end consent -> onboarding -> studio -> sample -> retake -> before/after -> delete all", async () => {
    const origImage = globalThis.Image;
    globalThis.Image = class MockImage {
      naturalWidth = 800;
      naturalHeight = 600;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(_val: string) {
        setTimeout(() => this.onload?.(), 0);
      }
    } as unknown as typeof Image;

    render(
      <AppProviders>
        <CoachStudio />
      </AppProviders>,
    );

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /Your Camera, Your Rules/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Continue to Studio/i }));
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /Dial In Your Style DNA/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Enter Viewfinder/i }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Backlit Portrait/i })).toBeInTheDocument();
    });

    // Toggle grid, pose, Pro mode, voice, and scene select
    fireEvent.click(screen.getByRole("button", { name: /Grid mode/i }));
    fireEvent.click(screen.getByRole("button", { name: /Pose/i }));
    fireEvent.click(screen.getByRole("button", { name: /Beginner/i }));
    fireEvent.click(screen.getByRole("button", { name: /Voice Off/i }));
    fireEvent.change(screen.getByLabelText(/Scene Type/i), { target: { value: "street" } });

    // Switch to camera mode and back to upload
    fireEvent.click(screen.getByRole("button", { name: /Live Camera/i }));
    fireEvent.click(screen.getByRole("button", { name: /Upload \/ Sample/i }));

    // Run Backlit Portrait sample
    fireEvent.click(screen.getByRole("button", { name: /Backlit Portrait/i }));
    await waitFor(() => {
      expect(screen.getByText(/#1 Next Move/i)).toBeInTheDocument();
    });

    // Open Edit & Animate creative lab and return to viewfinder
    fireEvent.click(screen.getByRole("button", { name: /Edit & Animate/i }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Back to Viewfinder/i })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: /Back to Viewfinder/i }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Backlit Portrait/i })).toBeInTheDocument();
    });

    // Upload a file via file input
    const uploadInputs = document.querySelectorAll('input[type="file"]');
    const firstInput = uploadInputs[0] as HTMLInputElement;
    if (firstInput) {
      const file = new File(["mock"], "test.jpg", { type: "image/jpeg" });
      Object.defineProperty(HTMLCanvasElement.prototype, "toDataURL", {
        configurable: true,
        value: () => "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/",
      });
      URL.createObjectURL = vi.fn().mockReturnValue("blob:upload");
      URL.revokeObjectURL = vi.fn();
      fireEvent.change(firstInput, { target: { files: [file] } });
      await waitFor(() => {
        expect(screen.getByText(/#1 Next Move/i)).toBeInTheDocument();
      });
    }

    // Simulate improved retake -> Before/After
    fireEvent.click(screen.getByRole("button", { name: /Simulate Improved Retake/i }));
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /Before & After Progress/i })).toBeInTheDocument();
    });

    // Return to studio from Before/After
    fireEvent.click(screen.getByRole("button", { name: /Coach Another Shot/i }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Backlit Portrait/i })).toBeInTheDocument();
    });

    // Open & close payload inspector
    fireEvent.click(screen.getByRole("button", { name: /What is sent to AI\?/i }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Close payload inspector/i }));

    // Delete all resets back to Consent screen
    fireEvent.click(screen.getByRole("button", { name: /Delete All/i }));
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /Your Camera, Your Rules/i })).toBeInTheDocument();
    });

    globalThis.Image = origImage;
  });

  it("runs CoachStudio with active mocked camera and initialDemoSample", async () => {
    const origImage = globalThis.Image;
    globalThis.Image = class MockImage {
      naturalWidth = 800;
      naturalHeight = 600;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(_val: string) {
        setTimeout(() => this.onload?.(), 0);
      }
    } as unknown as typeof Image;

    const stopTrack = vi.fn();
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: {
        getUserMedia: vi.fn().mockResolvedValue({
          getTracks: () => [{ stop: stopTrack }],
        }),
      },
    });
    Object.defineProperty(HTMLMediaElement.prototype, "play", {
      configurable: true,
      value: vi.fn().mockResolvedValue(undefined),
    });

    const { unmount } = render(
      <AppProviders>
        <CoachStudio initialDemoSample />
      </AppProviders>,
    );

    await waitFor(() => {
      expect(screen.getByText(/#1 Next Move/i)).toBeInTheDocument();
    });

    // Click Style DNA edit button
    fireEvent.click(screen.getByRole("button", { name: /Style DNA/i }));
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /Dial In Your Style DNA/i })).toBeInTheDocument();
    });

    // Fire deviceorientation event
    window.dispatchEvent(new Event("deviceorientation"));

    unmount();
    globalThis.Image = origImage;
  });

  it("handles active camera capture and 2s live HUD toggle in CoachStudio", async () => {
    const origImage = globalThis.Image;
    globalThis.Image = class MockImage {
      naturalWidth = 800;
      naturalHeight = 600;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(_val: string) {
        setTimeout(() => this.onload?.(), 0);
      }
    } as unknown as typeof Image;

    const stopTrack = vi.fn();
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: {
        getUserMedia: vi.fn().mockResolvedValue({
          getTracks: () => [{ stop: stopTrack }],
        }),
      },
    });
    Object.defineProperty(HTMLMediaElement.prototype, "play", {
      configurable: true,
      value: vi.fn().mockResolvedValue(undefined),
    });
    Object.defineProperty(HTMLMediaElement.prototype, "readyState", {
      configurable: true,
      get: () => 4,
    });
    Object.defineProperty(HTMLCanvasElement.prototype, "toDataURL", {
      configurable: true,
      value: () => "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/",
    });

    render(
      <AppProviders>
        <CoachStudio />
      </AppProviders>,
    );

    await waitFor(() => {
      expect(screen.getByRole("switch", { name: /Camera Access/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("switch", { name: /Camera Access/i }));
    fireEvent.click(screen.getByRole("button", { name: /Continue to Studio/i }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Enter Viewfinder/i })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: /Enter Viewfinder/i }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Start 2s Live HUD/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Start 2s Live HUD/i }));
    fireEvent.click(screen.getByRole("button", { name: /Coach This Shot/i }));
    await waitFor(() => {
      expect(screen.getByText(/#1 Next Move/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Retake & Compare/i }));
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /Before & After Progress/i })).toBeInTheDocument();
    });

    globalThis.Image = origImage;
  });
});
