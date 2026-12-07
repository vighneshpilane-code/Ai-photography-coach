"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Camera,
  CameraOff,
  Eye,
  Film,
  Grid,
  ImagePlus,
  Lock,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  UserCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppContext } from "@/components/providers/app-providers";
import { CameraHudCanvas, type GridMode } from "@/features/capture/camera-hud-canvas";
import { BeforeAfterPanel } from "@/features/coach/before-after-panel";
import { CoachingPanel } from "@/features/coach/coaching-panel";
import { CreativeSuite } from "@/features/editor/creative-suite";
import { ConsentGate } from "@/features/privacy/consent-gate";
import { PayloadInspectorModal } from "@/features/privacy/payload-inspector-modal";
import { OnboardingWizard } from "@/features/profile/onboarding-wizard";
import { REALTIME_CONFIG, SCENE_TYPES, type SceneType } from "@/lib/constants";
import { loadAuthSession, type AuthSession } from "@/lib/auth/client-session";
import { VARIANTS } from "@/lib/motion/tokens";
import type {
  BeforeAfterResponse,
  ClientTelemetry,
  CoachingResponse,
  ConsentState,
  ImagePayload,
  RealtimeTipResponse,
  UserProfile,
} from "@/lib/safety/schemas";
import {
  DEFAULT_CONSENT,
  DEFAULT_PROFILE,
  deleteAllLocalData,
  loadConsentState,
  loadUserProfile,
  saveConsentState,
  saveUserProfile,
} from "@/lib/storage/indexeddb";
import { captureVideoFrameClean, stripExifAndDownscale } from "@/lib/vision/exif-stripper";
import { detectOnDeviceFrame, type PoseLandmarkPoint } from "@/lib/vision/mediapipe-client";
import {
  buildClientTelemetry,
  buildOnDeviceBeforeAfter,
  buildOnDeviceCoaching,
  buildOnDeviceRealtimeTip,
} from "@/lib/vision/signal-analysis";

type StudioStep = "consent" | "onboarding" | "studio" | "creative" | "before-after";

const SAMPLE_PRESETS = [
  {
    id: "backlight",
    label: "Backlit Portrait",
    src: "/images/before-backlight.jpg",
    retakeSrc: "/images/after-balanced.jpg",
    sceneType: "portrait" as SceneType,
    tiltDeg: 3.4,
  },
  {
    id: "street",
    label: "Neon Rain Street",
    src: "/images/street-rain.jpg",
    retakeSrc: "/images/hero-rooftop.jpg",
    sceneType: "street" as SceneType,
    tiltDeg: -2.9,
  },
  {
    id: "food",
    label: "Cafe Food Flatlay",
    src: "/images/food-brunch.jpg",
    retakeSrc: "/images/food-brunch.jpg",
    sceneType: "food" as SceneType,
    tiltDeg: 0.4,
  },
  {
    id: "travel",
    label: "Sunrise Ridge Vista",
    src: "/images/travel-mountain.jpg",
    retakeSrc: "/images/travel-mountain.jpg",
    sceneType: "travel" as SceneType,
    tiltDeg: 1.1,
  },
];

async function analyzeImageElementTelemetry(
  imgEl: HTMLImageElement,
  horizonTiltDeg = 0,
): Promise<ClientTelemetry> {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 120;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas context unavailable");
  }
  ctx.drawImage(imgEl, 0, 0, canvas.width, canvas.height);
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);

  return buildClientTelemetry({
    rgba: data,
    width: canvas.width,
    height: canvas.height,
    horizonTiltDeg,
    subjectBox: { x: 0.34, y: 0.24, width: 0.32, height: 0.56 },
    detectedPersonCount: 1,
  });
}

export function CoachStudio({ initialDemoSample }: { initialDemoSample?: boolean }) {
  const { dict } = useAppContext();

  const [step, setStep] = useState<StudioStep>(initialDemoSample ? "studio" : "consent");
  const [consent, setConsent] = useState<ConsentState>(DEFAULT_CONSENT);
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);

  const [captureMode, setCaptureMode] = useState<"camera" | "upload">(
    initialDemoSample ? "upload" : "camera",
  );
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);

  const [gridMode, setGridMode] = useState<GridMode>("thirds");
  const [showPoseSkeleton, setShowPoseSkeleton] = useState(true);
  const [selectedScene, setSelectedScene] = useState<SceneType>("portrait");

  const [previewSrc, setPreviewSrc] = useState<string>(
    initialDemoSample ? "/images/before-backlight.jpg" : "",
  );
  const [currentPayload, setCurrentPayload] = useState<ImagePayload | null>(null);
  const [currentTelemetry, setCurrentTelemetry] = useState<ClientTelemetry | null>(null);

  const [coaching, setCoaching] = useState<CoachingResponse | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [liveTip, setLiveTip] = useState<RealtimeTipResponse | null>(null);
  const [liveCoachEnabled, setLiveCoachEnabled] = useState(false);

  const [beforeShot, setBeforeShot] = useState<{
    src: string;
    telemetry: ClientTelemetry;
    payload: ImagePayload | null;
  } | null>(null);
  const [afterSrc, setAfterSrc] = useState<string>("");
  const [comparison, setComparison] = useState<BeforeAfterResponse | null>(null);

  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [authSession, setAuthSession] = useState<AuthSession | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const telemetryRef = useRef<ClientTelemetry | null>(null);
  const poseRef = useRef<PoseLandmarkPoint[]>([]);
  const gyroTiltRef = useRef<number>(0);
  const lastTipCallMsRef = useRef<number>(0);

  // Load persisted local preferences from IndexedDB
  useEffect(() => {
    setAuthSession(loadAuthSession());
    void (async () => {
      const savedConsent = await loadConsentState();
      const savedProfile = await loadUserProfile();
      setConsent(savedConsent);
      setProfile(savedProfile);

      if (!initialDemoSample && savedConsent.consentedAt) {
        setStep("studio");
        setCaptureMode(savedConsent.cameraAllowed ? "camera" : "upload");
      }
    })();
  }, [initialDemoSample]);

  // Listen to DeviceOrientation for live horizon tilt
  useEffect(() => {
    const onOrientation = (e: DeviceOrientationEvent) => {
      if (typeof e.gamma === "number") {
        gyroTiltRef.current = Math.max(-45, Math.min(45, e.gamma));
      }
    };
    window.addEventListener("deviceorientation", onOrientation);
    return () => window.removeEventListener("deviceorientation", onOrientation);
  }, []);

  // Start / Stop camera cleanly
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  const startCamera = useCallback(async () => {
    setCameraError(null);
    if (!consent.cameraAllowed) {
      setCameraError(
        "Camera permission is toggled off in Privacy Consent. Using Upload / Sample mode.",
      );
      setCaptureMode("upload");
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Camera API unavailable in this browser. Switched to Upload / Sample mode.");
      setCaptureMode("upload");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
    } catch {
      setCameraError(
        "Camera permission was denied or no device was found. Upload or test a sample image below.",
      );
      setCaptureMode("upload");
      setCameraActive(false);
    }
  }, [consent.cameraAllowed]);

  useEffect(() => {
    if (step === "studio" && captureMode === "camera" && consent.cameraAllowed) {
      void startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [step, captureMode, consent.cameraAllowed, startCamera, stopCamera]);

  // Live 60fps CV telemetry + throttled ~2s real-time tip loop
  useEffect(() => {
    if (step !== "studio" || captureMode !== "camera" || !cameraActive) return;

    let active = true;
    const sampleCanvas = document.createElement("canvas");
    sampleCanvas.width = 160;
    sampleCanvas.height = 120;
    const sampleCtx = sampleCanvas.getContext("2d");

    const interval = setInterval(() => {
      void (async () => {
        const video = videoRef.current;
        if (!active || !video || video.readyState < 2 || !sampleCtx) return;

        sampleCtx.drawImage(video, 0, 0, sampleCanvas.width, sampleCanvas.height);
        const { data } = sampleCtx.getImageData(0, 0, sampleCanvas.width, sampleCanvas.height);

        const vision = await detectOnDeviceFrame(video, performance.now(), poseRef.current);
        poseRef.current = vision.poseLandmarks;

        const nextTelemetry = buildClientTelemetry({
          rgba: data,
          width: sampleCanvas.width,
          height: sampleCanvas.height,
          subjectBox: vision.subjectBox,
          horizonTiltDeg: gyroTiltRef.current,
          detectedPersonCount: vision.detectedPersonCount,
        });

        telemetryRef.current = nextTelemetry;
        setCurrentTelemetry(nextTelemetry);

        const now = Date.now();
        if (
          liveCoachEnabled &&
          now - lastTipCallMsRef.current >= REALTIME_CONFIG.sampleIntervalMs
        ) {
          lastTipCallMsRef.current = now;
          if (!consent.sendFramesToAi || !navigator.onLine) {
            setLiveTip(buildOnDeviceRealtimeTip(nextTelemetry, "on-device"));
          } else {
            try {
              const frame = captureVideoFrameClean(video, REALTIME_CONFIG.frameMaxDimensionPx);
              const res = await fetch("/api/realtime", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  image: frame.payload,
                  telemetry: nextTelemetry,
                  profile,
                  lastTip: liveTip?.topAction,
                }),
              });
              if (res.ok) {
                const json = (await res.json()) as RealtimeTipResponse;
                setLiveTip(json);
              } else {
                setLiveTip(buildOnDeviceRealtimeTip(nextTelemetry, "on-device"));
              }
            } catch {
              setLiveTip(buildOnDeviceRealtimeTip(nextTelemetry, "on-device"));
            }
          }
        }
      })();
    }, 350);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [
    step,
    captureMode,
    cameraActive,
    liveCoachEnabled,
    consent.sendFramesToAi,
    profile,
    liveTip?.topAction,
  ]);

  const runCoachingAnalysis = async (
    imgUrl: string,
    payload: ImagePayload | null,
    telemetry: ClientTelemetry,
    isRetake = false,
  ) => {
    setIsAnalyzing(true);
    setStatusBanner(null);

    try {
      if (isRetake && beforeShot) {
        let compResult: BeforeAfterResponse;
        if (!consent.sendFramesToAi || !navigator.onLine || initialDemoSample) {
          compResult = buildOnDeviceBeforeAfter(
            beforeShot.telemetry,
            telemetry,
            initialDemoSample ? "demo" : "on-device",
          );
        } else {
          const resp = await fetch("/api/before-after", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              beforeImage: beforeShot.payload ?? undefined,
              afterImage: payload ?? undefined,
              beforeTelemetry: beforeShot.telemetry,
              afterTelemetry: telemetry,
              profile,
            }),
          });
          compResult = resp.ok
            ? ((await resp.json()) as BeforeAfterResponse)
            : buildOnDeviceBeforeAfter(beforeShot.telemetry, telemetry, "on-device");
        }

        setAfterSrc(imgUrl);
        setComparison(compResult);
        setStep("before-after");

        if (
          compResult.objectiveScoreAfter > compResult.objectiveScoreBefore &&
          typeof navigator.vibrate === "function"
        ) {
          navigator.vibrate([30, 40, 50]);
        }
        return;
      }

      let result: CoachingResponse;
      if (!consent.sendFramesToAi || !navigator.onLine || initialDemoSample) {
        result = buildOnDeviceCoaching(
          telemetry,
          profile,
          selectedScene,
          initialDemoSample ? "demo" : "on-device",
        );
      } else {
        const resp = await fetch("/api/coach", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            image: payload ?? undefined,
            telemetry,
            profile,
            requestedSceneType: selectedScene,
          }),
        });
        result = resp.ok
          ? ((await resp.json()) as CoachingResponse)
          : buildOnDeviceCoaching(telemetry, profile, selectedScene, "on-device");
      }

      setCoaching(result);
      setBeforeShot({ src: imgUrl, telemetry, payload });

      if (typeof navigator.vibrate === "function") {
        navigator.vibrate(25);
      }
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAnalyzeSample = async (preset: (typeof SAMPLE_PRESETS)[number], isRetake = false) => {
    const src = isRetake ? preset.retakeSrc : preset.src;
    setSelectedScene(preset.sceneType);
    setCaptureMode("upload");
    setPreviewSrc(src);

    const img = new Image();
    img.src = src;
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Failed to load sample"));
    });

    const tilt = isRetake ? 0.2 : preset.tiltDeg;
    const telemetry = await analyzeImageElementTelemetry(img, tilt);
    telemetryRef.current = telemetry;
    setCurrentTelemetry(telemetry);
    setCurrentPayload(null);

    await runCoachingAnalysis(src, null, telemetry, isRetake);
  };

  // Auto-run first sample on /demo page
  useEffect(() => {
    if (initialDemoSample && !coaching && !isAnalyzing) {
      void handleAnalyzeSample(SAMPLE_PRESETS[0]!, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialDemoSample]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, isRetake = false) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const stripped = await stripExifAndDownscale(file);
      setCaptureMode("upload");
      setPreviewSrc(stripped.dataUrl);
      setCurrentPayload(stripped.payload);

      const img = new Image();
      img.src = stripped.dataUrl;
      await new Promise<void>((resolve) => {
        img.onload = () => resolve();
      });

      const telemetry = await analyzeImageElementTelemetry(img, 0);
      telemetryRef.current = telemetry;
      setCurrentTelemetry(telemetry);

      await runCoachingAnalysis(stripped.dataUrl, stripped.payload, telemetry, isRetake);
    } catch (err) {
      setStatusBanner(err instanceof Error ? err.message : "Could not process image.");
    } finally {
      e.target.value = "";
    }
  };

  const handleCaptureCameraFrame = async (isRetake = false) => {
    const video = videoRef.current;
    if (!video || video.readyState < 2) return;

    const clean = captureVideoFrameClean(video);
    setCurrentPayload(clean.payload);
    setPreviewSrc(clean.dataUrl);

    const telemetry =
      telemetryRef.current ??
      (await (async () => {
        const img = new Image();
        img.src = clean.dataUrl;
        await new Promise<void>((resolve) => {
          img.onload = () => resolve();
        });
        return analyzeImageElementTelemetry(img, gyroTiltRef.current);
      })());

    setCurrentTelemetry(telemetry);
    await runCoachingAnalysis(clean.dataUrl, clean.payload, telemetry, isRetake);
  };

  const handleConsentContinue = async () => {
    const nextConsent = { ...consent, consentedAt: new Date().toISOString() };
    setConsent(nextConsent);
    await saveConsentState(nextConsent);
    setStep("onboarding");
  };

  const handleOnboardingComplete = async () => {
    await saveUserProfile(profile);
    setCaptureMode(consent.cameraAllowed ? "camera" : "upload");
    setStep("studio");
  };

  const handleDeleteAll = async () => {
    stopCamera();
    await deleteAllLocalData();
    setConsent(DEFAULT_CONSENT);
    setProfile(DEFAULT_PROFILE);
    setCoaching(null);
    setBeforeShot(null);
    setComparison(null);
    setPreviewSrc("");
    setCurrentPayload(null);
    setStatusBanner("All local preferences, consent, and cached frames erased.");
    setStep("consent");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Top Privacy & Studio Indicator Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-glass)] px-4 py-2.5 text-xs backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-3">
          {cameraActive ? (
            <span className="inline-flex items-center gap-1.5 font-semibold text-rose-400">
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-rose-500" />
              Camera Active (Local)
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-[var(--text-muted)]">
              <CameraOff className="h-3.5 w-3.5" aria-hidden="true" />
              Camera Standby
            </span>
          )}

          <span className="inline-flex items-center gap-1.5 font-medium text-emerald-400">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            {consent.sendFramesToAi && !initialDemoSample
              ? dict.coach.aiActive
              : dict.coach.onDeviceOnly}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {authSession ? (
            <span className="inline-flex min-h-[34px] items-center rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 font-medium text-emerald-300">
              {authSession.displayName}
            </span>
          ) : (
            <Link
              href="/login"
              className="inline-flex min-h-[34px] items-center rounded-lg border border-[var(--border-subtle)] px-2.5 font-medium text-[var(--accent-coral)] hover:border-[var(--accent-coral)]"
            >
              Sign In (OTP)
            </Link>
          )}

          <button
            type="button"
            onClick={() => setInspectorOpen(true)}
            className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-2.5 font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            {dict.coach.inspectPayload}
          </button>

          {step !== "consent" ? (
            <button
              type="button"
              onClick={() => setStep("onboarding")}
              className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-2.5 font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              Style DNA
            </button>
          ) : null}

          <button
            type="button"
            onClick={handleDeleteAll}
            className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-rose-500/30 px-2.5 font-medium text-rose-300 hover:bg-rose-500/10"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Delete All
          </button>
        </div>
      </div>

      {statusBanner ? (
        <div
          role="status"
          className="mb-5 rounded-2xl border border-amber-400/40 bg-amber-500/10 px-4 py-3 text-xs font-medium text-amber-200"
        >
          {statusBanner}
        </div>
      ) : null}

      <AnimatePresence mode="wait">
        {step === "consent" ? (
          <ConsentGate
            key="consent"
            consent={consent}
            onChange={setConsent}
            onContinue={handleConsentContinue}
            onDeleteAll={handleDeleteAll}
          />
        ) : null}

        {step === "onboarding" ? (
          <OnboardingWizard
            key="onboarding"
            profile={profile}
            onChange={setProfile}
            onComplete={handleOnboardingComplete}
          />
        ) : null}

        {step === "studio" ? (
          <motion.div
            key="studio"
            variants={VARIANTS.fadeIn}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="grid gap-6 lg:grid-cols-12"
          >
            {/* Left: Viewfinder & Controls */}
            <div className="space-y-4 lg:col-span-7">
              <div className="glass-card-gradient rounded-3xl p-4">
                {/* Mode & Scene Switchers */}
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 rounded-xl bg-white/5 p-1">
                    <button
                      type="button"
                      onClick={() => setCaptureMode("camera")}
                      className={`min-h-[36px] cursor-pointer rounded-lg px-3 text-xs font-semibold transition ${
                        captureMode === "camera"
                          ? "brand-gradient-bg text-white"
                          : "text-[var(--text-secondary)]"
                      }`}
                    >
                      {dict.coach.liveMode}
                    </button>
                    <button
                      type="button"
                      onClick={() => setCaptureMode("upload")}
                      className={`min-h-[36px] cursor-pointer rounded-lg px-3 text-xs font-semibold transition ${
                        captureMode === "upload"
                          ? "brand-gradient-bg text-white"
                          : "text-[var(--text-secondary)]"
                      }`}
                    >
                      {dict.coach.uploadMode}
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <label htmlFor="scene-select" className="sr-only">
                      Scene Type
                    </label>
                    <select
                      id="scene-select"
                      value={selectedScene}
                      onChange={(e) => setSelectedScene(e.target.value as SceneType)}
                      className="min-h-[36px] rounded-xl border border-[var(--border-subtle)] bg-slate-950/70 px-2.5 text-xs font-medium text-[var(--text-primary)] capitalize"
                    >
                      {SCENE_TYPES.filter((s) => s !== "unknown").map((sc) => (
                        <option key={sc} value={sc}>
                          {sc}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() =>
                        setGridMode((m) =>
                          m === "thirds" ? "golden" : m === "golden" ? "none" : "thirds",
                        )
                      }
                      aria-label={`Grid mode: ${gridMode}`}
                      className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-xl border border-[var(--border-subtle)] px-2.5 text-xs text-[var(--text-secondary)]"
                    >
                      <Grid className="h-3.5 w-3.5" aria-hidden="true" />
                      {gridMode}
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowPoseSkeleton((v) => !v)}
                      aria-pressed={showPoseSkeleton}
                      className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-xl border px-2.5 text-xs ${
                        showPoseSkeleton
                          ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-300"
                          : "border-[var(--border-subtle)] text-[var(--text-secondary)]"
                      }`}
                    >
                      <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      Pose
                    </button>
                  </div>
                </div>

                {/* Viewfinder Stage */}
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-slate-950">
                  {captureMode === "camera" ? (
                    <video
                      ref={videoRef}
                      playsInline
                      muted
                      className="h-full w-full object-cover"
                    />
                  ) : previewSrc ? (
                    <img
                      src={previewSrc}
                      alt="Uploaded or sample scene in viewfinder"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-sm text-[var(--text-secondary)]">
                      <ImagePlus
                        className="h-10 w-10 text-[var(--accent-violet)]"
                        aria-hidden="true"
                      />
                      <p>Upload a photo or select a sample scenario below.</p>
                    </div>
                  )}

                  {/* 60fps Canvas HUD */}
                  <CameraHudCanvas
                    gridMode={gridMode}
                    showPoseSkeleton={showPoseSkeleton}
                    telemetryRef={telemetryRef}
                    poseRef={poseRef}
                  />

                  {/* Live 2s Micro-Tip Chip */}
                  {liveCoachEnabled && liveTip ? (
                    <div
                      role="status"
                      aria-live="polite"
                      className="absolute inset-x-4 bottom-4 rounded-xl border border-white/15 bg-slate-950/85 px-4 py-2.5 text-xs font-semibold text-white shadow-lg backdrop-blur-md"
                    >
                      <span className="mr-2 text-[var(--accent-coral)]">LIVE:</span>
                      {liveTip.topAction}
                    </div>
                  ) : null}
                </div>

                {cameraError ? (
                  <p role="alert" className="mt-2 text-xs text-amber-300">
                    {cameraError}
                  </p>
                ) : null}

                {/* Action Bar */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {captureMode === "camera" && cameraActive ? (
                      <>
                        <Button onClick={() => void handleCaptureCameraFrame(false)}>
                          <Camera className="h-4 w-4" aria-hidden="true" />
                          {dict.coach.analyzeBtn}
                        </Button>
                        <Button
                          variant={liveCoachEnabled ? "secondary" : "glass"}
                          onClick={() => setLiveCoachEnabled((v) => !v)}
                        >
                          <Sparkles className="h-4 w-4" aria-hidden="true" />
                          {liveCoachEnabled ? "Pause 2s Live HUD" : "Start 2s Live HUD"}
                        </Button>
                      </>
                    ) : (
                      <label className="brand-gradient-bg inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl px-5 text-sm font-semibold text-white shadow hover:brightness-110">
                        <ImagePlus className="h-4 w-4" aria-hidden="true" />
                        Upload Photo
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) => void handleFileUpload(e, false)}
                          className="sr-only"
                        />
                      </label>
                    )}

                    {beforeShot ? (
                      <Button variant="glass" onClick={() => setStep("creative")}>
                        <Film className="h-4 w-4" aria-hidden="true" />
                        Edit &amp; Animate
                      </Button>
                    ) : null}

                    {/* Retake & Compare CTA once initial shot has been coached */}
                    {beforeShot ? (
                      captureMode === "camera" && cameraActive ? (
                        <Button
                          variant="secondary"
                          onClick={() => void handleCaptureCameraFrame(true)}
                        >
                          <RefreshCw className="h-4 w-4" aria-hidden="true" />
                          {dict.coach.retakeBtn}
                        </Button>
                      ) : (
                        <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--accent-violet)]">
                          <RefreshCw className="h-4 w-4" aria-hidden="true" />
                          Upload Retake
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={(e) => void handleFileUpload(e, true)}
                            className="sr-only"
                          />
                        </label>
                      )
                    ) : null}
                  </div>

                  {currentTelemetry ? (
                    <div className="flex items-center gap-3 font-mono text-[11px] text-[var(--text-muted)]">
                      <span>Luma: {Math.round(currentTelemetry.meanLuma)}</span>
                      <span>Tilt: {currentTelemetry.horizonTiltDeg.toFixed(1)}°</span>
                      <span className="capitalize">
                        {currentTelemetry.lightingCondition.replace("_", " ")}
                      </span>
                    </div>
                  ) : null}
                </div>
              </div>

              {/* Sample Scenarios Strip (always accessible for quick testing & Demo Mode) */}
              <div className="glass-card rounded-2xl p-4">
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                    Instant Sample Scenes (Zero API Key Needed)
                  </span>
                  {beforeShot ? (
                    <button
                      type="button"
                      onClick={() => void handleAnalyzeSample(SAMPLE_PRESETS[0]!, true)}
                      className="cursor-pointer text-xs font-semibold text-emerald-400 hover:underline"
                    >
                      Simulate Improved Retake →
                    </button>
                  ) : null}
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {SAMPLE_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => void handleAnalyzeSample(preset, false)}
                      className="min-h-[40px] cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-white/[0.02] px-3 py-2 text-left text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent-violet)] hover:text-[var(--text-primary)]"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Coaching Output */}
            <div className="lg:col-span-5">
              <CoachingPanel
                coaching={coaching}
                isLoading={isAnalyzing}
                profile={profile}
                onToggleProMode={() => {
                  const next: UserProfile = {
                    ...profile,
                    skillLevel: profile.skillLevel === "pro" ? "beginner" : "pro",
                  };
                  setProfile(next);
                  void saveUserProfile(next);
                }}
                onToggleVoice={() => {
                  const next: UserProfile = {
                    ...profile,
                    voiceGuidance: !profile.voiceGuidance,
                  };
                  setProfile(next);
                  void saveUserProfile(next);
                }}
              />
            </div>
          </motion.div>
        ) : null}

        {step === "creative" ? (
          <motion.div
            key="creative"
            variants={VARIANTS.fadeIn}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="space-y-4"
          >
            <div className="flex items-center justify-between">
              <Button variant="secondary" size="sm" onClick={() => setStep("studio")}>
                ← Back to Viewfinder
              </Button>
            </div>
            <CreativeSuite
              initialImageSrc={previewSrc || "/images/hero-rooftop.jpg"}
              telemetry={currentTelemetry}
            />
          </motion.div>
        ) : null}

        {step === "before-after" && beforeShot && comparison ? (
          <BeforeAfterPanel
            key="before-after"
            beforeSrc={beforeShot.src}
            afterSrc={afterSrc || beforeShot.src}
            comparison={comparison}
            onResetLoop={() => {
              setComparison(null);
              setStep("studio");
            }}
          />
        ) : null}
      </AnimatePresence>

      <PayloadInspectorModal
        open={inspectorOpen}
        onClose={() => setInspectorOpen(false)}
        sendFramesToAi={consent.sendFramesToAi && !initialDemoSample}
        imagePayload={currentPayload}
        telemetry={currentTelemetry}
        profile={profile}
      />
    </div>
  );
}
