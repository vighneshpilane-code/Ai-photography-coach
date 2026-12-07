import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CreativeSuite } from "@/features/editor/creative-suite";
import { PhotoAnimatorPanel } from "@/features/editor/photo-animator-panel";
import { PhotoEditorPanel } from "@/features/editor/photo-editor-panel";

describe("Creative Photo Editor & Animator Panels", () => {
  it("renders PhotoEditorPanel, applies presets, auto-fix, sliders, compare, and export", async () => {
    const origImage = globalThis.Image;
    globalThis.Image = class MockImage {
      naturalWidth = 800;
      naturalHeight = 600;
      onload: (() => void) | null = null;
      set src(_val: string) {
        setTimeout(() => this.onload?.(), 0);
      }
    } as unknown as typeof Image;

    Object.defineProperty(HTMLCanvasElement.prototype, "toDataURL", {
      configurable: true,
      value: () => "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/",
    });

    const onExport = vi.fn();
    const onAnimate = vi.fn();

    render(
      <PhotoEditorPanel
        imageSrc="/images/hero-rooftop.jpg"
        telemetry={null}
        onExportEdited={onExport}
        onSendToAnimator={onAnimate}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Coral & Violet 35mm/i }));
    fireEvent.click(screen.getByRole("button", { name: "1:1" }));
    fireEvent.change(screen.getByLabelText(/Exposure/i), { target: { value: "20" } });
    fireEvent.click(screen.getByRole("button", { name: /Compare Original/i }));
    fireEvent.click(screen.getByRole("button", { name: /AI Coach Auto-Fix/i }));
    expect(screen.getByText(/Applied AI Coach Auto-Fix/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Download Edited JPEG/i }));
    await waitFor(() => {
      expect(onExport).toHaveBeenCalledOnce();
    });

    fireEvent.click(screen.getByRole("button", { name: /Animate This Edit/i }));
    await waitFor(() => {
      expect(onAnimate).toHaveBeenCalledOnce();
    });

    fireEvent.click(screen.getByRole("button", { name: /Reset/i }));
    globalThis.Image = origImage;
  });

  it("renders PhotoAnimatorPanel and switches presets, duration, speed, intensity, and export", async () => {
    const origImage = globalThis.Image;
    globalThis.Image = class MockImage {
      naturalWidth = 800;
      naturalHeight = 600;
      onload: (() => void) | null = null;
      set src(_val: string) {
        setTimeout(() => this.onload?.(), 0);
      }
    } as unknown as typeof Image;

    const rafSpy = vi.spyOn(window, "requestAnimationFrame").mockReturnValue(1);
    const cancelSpy = vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});

    render(<PhotoAnimatorPanel imageSrc="/images/hero-rooftop.jpg" />);

    fireEvent.click(screen.getByRole("button", { name: /Coral Light Leak/i }));
    fireEvent.click(screen.getByRole("button", { name: "8s" }));
    fireEvent.click(screen.getByRole("button", { name: "1.5x" }));
    fireEvent.change(screen.getByLabelText(/Motion Intensity/i), { target: { value: "0.9" } });
    fireEvent.click(screen.getByRole("button", { name: /Pause/i }));
    expect(screen.getByRole("button", { name: /Play/i })).toBeInTheDocument();

    // Trigger export gracefully (MediaRecorder unavailable in jsdom)
    await waitFor(() => {
      fireEvent.click(screen.getByRole("button", { name: /Export Animated Video/i }));
    });

    rafSpy.mockRestore();
    cancelSpy.mockRestore();
    globalThis.Image = origImage;
  });

  it("switches between Photo Editor and Photo Animator inside CreativeSuite", async () => {
    const rafSpy = vi.spyOn(window, "requestAnimationFrame").mockReturnValue(1);
    const cancelSpy = vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});

    render(<CreativeSuite />);

    expect(screen.getByText(/35mm Film Looks/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Photo Animator/i }));
    expect(screen.getByText(/60fps Photo Animation Canvas/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Photo Editor/i }));
    expect(screen.getByText(/35mm Film Looks/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Choose sample photo/i), {
      target: { value: "/images/street-rain.jpg" },
    });

    const uploadInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    if (uploadInput) {
      const badFile = new File(["x"], "bad.gif", { type: "image/gif" });
      fireEvent.change(uploadInput, { target: { files: [badFile] } });
      await waitFor(() => {
        expect(screen.getByRole("alert")).toBeInTheDocument();
      });
    }

    rafSpy.mockRestore();
    cancelSpy.mockRestore();
  });
});
