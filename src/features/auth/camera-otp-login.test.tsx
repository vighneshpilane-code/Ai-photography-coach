import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CameraOtpLogin } from "./camera-otp-login";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

describe("CameraOtpLogin", () => {
  beforeEach(() => {
    pushMock.mockReset();
    window.localStorage.clear();
  });

  it("handles OTP send, 6-digit paste, autofill unlock, and guest access", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          sent: true,
          challengeToken: "mock-token-12345",
          expiresAt: Date.now() + 60_000,
          demoCode: "654321",
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          verified: true,
          session: {
            identifier: "lens@example.com",
            displayName: "lens",
            authenticatedAt: "2026-12-08T00:00:00Z",
            mode: "otp",
          },
        }),
      });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const onSuccess = vi.fn();
    render(<CameraOtpLogin redirectOnSuccess={null} onSuccess={onSuccess} />);

    // Short identifier triggers validation error
    fireEvent.change(screen.getByLabelText(/Email or Phone Number/i), {
      target: { value: "a" },
    });
    fireEvent.submit(screen.getByLabelText(/Email or Phone Number/i).closest("form")!);
    expect(screen.getByRole("alert")).toBeInTheDocument();

    // Enter valid identifier and send OTP
    fireEvent.change(screen.getByLabelText(/Email or Phone Number/i), {
      target: { value: "lens@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Send 6-Digit OTP/i }));

    await waitFor(() => {
      expect(screen.getByText(/Enter 6-Digit Shutter OTP/i)).toBeInTheDocument();
    });

    // Type/paste digits & use keyboard arrows + clear
    const d1 = screen.getByLabelText("OTP digit 1");
    const d2 = screen.getByLabelText("OTP digit 2");
    fireEvent.change(d1, { target: { value: "6" } });
    fireEvent.change(d1, { target: { value: "" } });
    fireEvent.keyDown(d1, { key: "ArrowRight" });
    fireEvent.keyDown(d2, { key: "ArrowLeft" });
    fireEvent.keyDown(d2, { key: "Backspace" });

    // Autofill & unlock
    fireEvent.click(screen.getByRole("button", { name: /Autofill & Unlock/i }));
    await waitFor(() => {
      expect(screen.getByText(/Welcome back, lens/i)).toBeInTheDocument();
    });
    expect(onSuccess).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole("button", { name: /Enter Coach Studio/i }));
    fireEvent.click(screen.getByRole("button", { name: /Open Edit & Animate/i }));
    expect(pushMock).toHaveBeenCalledTimes(2);
  });

  it("handles 6-digit paste and Change ID inside OTP stage", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        sent: true,
        challengeToken: "tok",
        expiresAt: Date.now() + 60_000,
        demoCode: "112233",
      }),
    }) as unknown as typeof fetch;

    render(<CameraOtpLogin redirectOnSuccess={null} />);
    fireEvent.change(screen.getByLabelText(/Email or Phone Number/i), {
      target: { value: "test@cam.io" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Send 6-Digit OTP/i }));
    await waitFor(() => {
      expect(screen.getByLabelText("OTP digit 1")).toBeInTheDocument();
    });

    // Paste 6 digits at once, then verify failure response on Verify & Enter Studio
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ verified: false, error: "Incorrect 6-digit OTP code." }),
    }) as unknown as typeof fetch;

    fireEvent.change(screen.getByLabelText("OTP digit 1"), { target: { value: "112233" } });
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/Incorrect 6-digit OTP code/i);
    });

    fireEvent.click(screen.getByRole("button", { name: /Change ID/i }));
    await waitFor(() => {
      expect(screen.getByLabelText(/Email or Phone Number/i)).toBeInTheDocument();
    });

    // Server error during OTP send
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ error: "Rate limited" }),
    }) as unknown as typeof fetch;
    fireEvent.change(screen.getByLabelText(/Email or Phone Number/i), {
      target: { value: "err@cam.io" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Send 6-Digit OTP/i }));
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Rate limited");
    });
  });

  it("supports Continue as Private Guest immediately", async () => {
    const onSuccess = vi.fn();
    render(<CameraOtpLogin redirectOnSuccess={null} onSuccess={onSuccess} />);

    fireEvent.click(screen.getByRole("button", { name: /Continue as Guest/i }));
    await waitFor(() => {
      expect(screen.getByText(/Welcome back, Private Guest/i)).toBeInTheDocument();
    });
    expect(onSuccess).toHaveBeenCalledWith(expect.objectContaining({ mode: "guest" }));
  });
});
