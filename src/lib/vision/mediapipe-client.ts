"use client";

import { REALTIME_CONFIG } from "@/lib/constants";
import type { NormalizedBox } from "@/lib/safety/schemas";

export interface PoseLandmarkPoint {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
}

export interface OnDeviceVisionFrame {
  poseLandmarks: PoseLandmarkPoint[];
  subjectBox: NormalizedBox | null;
  detectedPersonCount: number;
  visionBackend: "mediapipe" | "heuristic";
}

/**
 * Exponential smoothing of 2D pose landmarks to eliminate 60fps HUD skeleton jitter.
 */
export function lerpPoseLandmarks(
  prev: PoseLandmarkPoint[],
  next: PoseLandmarkPoint[],
  alpha: number = REALTIME_CONFIG.poseSmoothingFactor,
): PoseLandmarkPoint[] {
  if (prev.length !== next.length || prev.length === 0) {
    return next;
  }

  return next.map((pt, i) => {
    const p = prev[i];
    if (!p) return pt;
    return {
      x: p.x + (pt.x - p.x) * alpha,
      y: p.y + (pt.y - p.y) * alpha,
      z: pt.z !== undefined && p.z !== undefined ? p.z + (pt.z - p.z) * alpha : pt.z,
      visibility: pt.visibility,
    };
  });
}

/**
 * Computes a normalized bounding box around visible landmarks.
 */
export function computeSubjectBoxFromLandmarks(
  landmarks: PoseLandmarkPoint[],
): NormalizedBox | null {
  const visible = landmarks.filter((pt) => (pt.visibility ?? 1) > 0.35);
  if (visible.length < 3) return null;

  let minX = 1;
  let minY = 1;
  let maxX = 0;
  let maxY = 0;

  for (const pt of visible) {
    if (pt.x < minX) minX = pt.x;
    if (pt.y < minY) minY = pt.y;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.y > maxY) maxY = pt.y;
  }

  const clampedX = Math.max(0, minX - 0.04);
  const clampedY = Math.max(0, minY - 0.08);
  const width = Math.min(1 - clampedX, maxX - minX + 0.08);
  const height = Math.min(1 - clampedY, maxY - minY + 0.12);

  if (width <= 0.02 || height <= 0.02) return null;

  return { x: clampedX, y: clampedY, width, height };
}

interface MediaPipeDetectors {
  poseLandmarker: {
    detectForVideo: (
      video: HTMLVideoElement,
      timestampMs: number,
    ) => { landmarks?: PoseLandmarkPoint[][] };
    close: () => void;
  } | null;
  faceDetector: {
    detectForVideo: (
      video: HTMLVideoElement,
      timestampMs: number,
    ) => {
      detections?: Array<{
        boundingBox?: { originX: number; originY: number; width: number; height: number };
      }>;
    };
    close: () => void;
  } | null;
}

let cachedDetectors: MediaPipeDetectors | null = null;
let initPromise: Promise<MediaPipeDetectors> | null = null;

/**
 * Lazily initializes MediaPipe PoseLandmarker and FaceDetector in the browser.
 * Falls back gracefully to heuristic mode if WASM/CDN is blocked or offline.
 */
export async function getOnDeviceDetectors(): Promise<MediaPipeDetectors> {
  if (cachedDetectors) return cachedDetectors;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      const vision = await import("@mediapipe/tasks-vision");
      const fileset = await vision.FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm",
      );

      const poseLandmarker = await vision.PoseLandmarker.createFromOptions(fileset, {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
          delegate: "GPU",
        },
        runningMode: "VIDEO",
        numPoses: 2,
      });

      const faceDetector = await vision.FaceDetector.createFromOptions(fileset, {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite",
          delegate: "GPU",
        },
        runningMode: "VIDEO",
      });

      cachedDetectors = {
        poseLandmarker: poseLandmarker as unknown as MediaPipeDetectors["poseLandmarker"],
        faceDetector: faceDetector as unknown as MediaPipeDetectors["faceDetector"],
      };
      return cachedDetectors;
    } catch {
      cachedDetectors = { poseLandmarker: null, faceDetector: null };
      return cachedDetectors;
    }
  })();

  return initPromise;
}

/**
 * Runs on-device detection for a live video frame with zero raw frames leaving the browser.
 */
export async function detectOnDeviceFrame(
  video: HTMLVideoElement,
  timestampMs: number,
  prevLandmarks: PoseLandmarkPoint[] = [],
): Promise<OnDeviceVisionFrame> {
  const detectors = await getOnDeviceDetectors();

  if (!detectors.poseLandmarker || video.readyState < 2) {
    return {
      poseLandmarks: prevLandmarks,
      subjectBox: null,
      detectedPersonCount: 0,
      visionBackend: "heuristic",
    };
  }

  try {
    const poseRes = detectors.poseLandmarker.detectForVideo(video, timestampMs);
    const rawPose = poseRes.landmarks?.[0] ?? [];
    const smoothed = lerpPoseLandmarks(prevLandmarks, rawPose);
    let subjectBox = computeSubjectBoxFromLandmarks(smoothed);
    let personCount = poseRes.landmarks?.length ?? 0;

    if (!subjectBox && detectors.faceDetector) {
      const faceRes = detectors.faceDetector.detectForVideo(video, timestampMs);
      const detections = faceRes.detections ?? [];
      if (detections.length > 0) {
        personCount = Math.max(personCount, detections.length);
        const bb = detections[0]?.boundingBox;
        if (bb && video.videoWidth > 0 && video.videoHeight > 0) {
          subjectBox = {
            x: Math.max(0, bb.originX / video.videoWidth),
            y: Math.max(0, bb.originY / video.videoHeight),
            width: Math.min(1, bb.width / video.videoWidth),
            height: Math.min(1, bb.height / video.videoHeight),
          };
        }
      }
    }

    return {
      poseLandmarks: smoothed,
      subjectBox,
      detectedPersonCount: personCount,
      visionBackend: "mediapipe",
    };
  } catch {
    return {
      poseLandmarks: prevLandmarks,
      subjectBox: null,
      detectedPersonCount: 0,
      visionBackend: "heuristic",
    };
  }
}
