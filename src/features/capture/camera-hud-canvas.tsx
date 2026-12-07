"use client";

import React, { useEffect, useRef } from "react";
import { COMPOSITION_THRESHOLDS, REALTIME_CONFIG } from "@/lib/constants";
import type { PoseLandmarkPoint } from "@/lib/vision/mediapipe-client";
import type { ClientTelemetry } from "@/lib/safety/schemas";

export type GridMode = "thirds" | "golden" | "none";

interface CameraHudCanvasProps {
  gridMode: GridMode;
  showPoseSkeleton: boolean;
  telemetryRef: React.MutableRefObject<ClientTelemetry | null>;
  poseRef: React.MutableRefObject<PoseLandmarkPoint[]>;
}

const POSE_CONNECTIONS: ReadonlyArray<readonly [number, number]> = [
  [11, 12], // shoulders
  [11, 13],
  [13, 15], // left arm
  [12, 14],
  [14, 16], // right arm
  [11, 23],
  [12, 24],
  [23, 24], // hips
  [0, 11],
  [0, 12], // head to shoulders
];

/**
 * 60fps Canvas HUD overlay driven entirely by requestAnimationFrame and refs
 * so React never re-renders per frame.
 */
export function CameraHudCanvas({
  gridMode,
  showPoseSkeleton,
  telemetryRef,
  poseRef,
}: CameraHudCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;

    const draw = (timeMs: number) => {
      const parent = canvas.parentElement;
      if (parent) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = parent.clientWidth;
        const h = parent.clientHeight;
        if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
          canvas.width = Math.floor(w * dpr);
          canvas.height = Math.floor(h * dpr);
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        // 1. Composition Grid
        if (gridMode !== "none") {
          const ratios =
            gridMode === "thirds"
              ? [1 / 3, 2 / 3]
              : [COMPOSITION_THRESHOLDS.goldenRatio, 1 - COMPOSITION_THRESHOLDS.goldenRatio];

          ctx.save();
          ctx.strokeStyle =
            gridMode === "thirds" ? "rgba(255, 255, 255, 0.28)" : "rgba(255, 196, 107, 0.32)";
          ctx.lineWidth = 1;

          for (const r of ratios) {
            ctx.beginPath();
            ctx.moveTo(w * r, 0);
            ctx.lineTo(w * r, h);
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(0, h * r);
            ctx.lineTo(w, h * r);
            ctx.stroke();
          }

          // Power points
          ctx.fillStyle = "rgba(139, 92, 246, 0.7)";
          for (const rx of ratios) {
            for (const ry of ratios) {
              ctx.beginPath();
              ctx.arc(w * rx, h * ry, 3, 0, Math.PI * 2);
              ctx.fill();
            }
          }
          ctx.restore();
        }

        // 2. Headroom guide band (5% - 16%)
        ctx.save();
        ctx.fillStyle = "rgba(16, 185, 129, 0.08)";
        ctx.fillRect(0, h * COMPOSITION_THRESHOLDS.idealHeadroomMin, w, h * 0.11);
        ctx.restore();

        const telemetry = telemetryRef.current;

        // 3. Horizon Level Bar
        if (telemetry) {
          const tiltRad = (telemetry.horizonTiltDeg * Math.PI) / 180;
          const isLevel =
            Math.abs(telemetry.horizonTiltDeg) <= REALTIME_CONFIG.horizonLevelToleranceDeg;
          ctx.save();
          ctx.translate(w / 2, h / 2);
          ctx.rotate(tiltRad);
          ctx.strokeStyle = isLevel ? "#10b981" : "#f59e0b";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-48, 0);
          ctx.lineTo(-16, 0);
          ctx.moveTo(16, 0);
          ctx.lineTo(48, 0);
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(0, 0, 5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          // 4. Light direction / backlight indicator badge
          if (telemetry.isBacklit) {
            const pulse = 0.65 + 0.35 * Math.sin(timeMs * 0.006);
            ctx.save();
            ctx.strokeStyle = `rgba(251, 191, 36, ${pulse})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(w - 36, 36, 12, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = `rgba(251, 191, 36, ${pulse})`;
            ctx.font = "600 10px sans-serif";
            ctx.fillText("BACKLIT", w - 62, 60);
            ctx.restore();
          }

          // 5. Subject bounding box
          if (telemetry.subjectBox) {
            const b = telemetry.subjectBox;
            ctx.save();
            ctx.strokeStyle = "rgba(59, 130, 246, 0.7)";
            ctx.lineWidth = 1.5;
            ctx.setLineDash([6, 4]);
            ctx.strokeRect(b.x * w, b.y * h, b.width * w, b.height * h);
            ctx.restore();
          }
        }

        // 6. Smooth Pose Skeleton Overlay
        const landmarks = poseRef.current;
        if (showPoseSkeleton && landmarks.length >= 17) {
          ctx.save();
          ctx.strokeStyle = "rgba(16, 185, 129, 0.85)";
          ctx.lineWidth = 2.5;
          ctx.lineCap = "round";

          for (const [a, b] of POSE_CONNECTIONS) {
            const pa = landmarks[a];
            const pb = landmarks[b];
            if (pa && pb && (pa.visibility ?? 1) > 0.35 && (pb.visibility ?? 1) > 0.35) {
              ctx.beginPath();
              ctx.moveTo(pa.x * w, pa.y * h);
              ctx.lineTo(pb.x * w, pb.y * h);
              ctx.stroke();
            }
          }

          ctx.fillStyle = "#ff6b6b";
          for (const idx of [0, 11, 12, 13, 14, 15, 16]) {
            const pt = landmarks[idx];
            if (pt && (pt.visibility ?? 1) > 0.35) {
              ctx.beginPath();
              ctx.arc(pt.x * w, pt.y * h, 4, 0, Math.PI * 2);
              ctx.fill();
            }
          }
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [gridMode, showPoseSkeleton, telemetryRef, poseRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
