import React from "react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { CameraOtpLogin } from "@/features/auth/camera-otp-login";

export default function LoginPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main id="main-content" className="mx-auto flex w-full max-w-6xl flex-1 items-center px-4 py-12 sm:px-6">
        <div className="w-full space-y-6">
          <div className="text-center">
            <p className="font-mono text-xs font-semibold tracking-widest text-[var(--accent-coral)] uppercase">
              See Your Style. Capture Your Story.
            </p>
            <h1 className="text-section mt-2 font-bold">Sign In to AI Photography Coach</h1>
          </div>
          <CameraOtpLogin />
        </div>
      </main>
      <Footer />
    </div>
  );
}
