import { IMAGE_CONSTRAINTS } from "@/lib/constants";
import type { ImagePayload } from "@/lib/safety/schemas";

export interface StrippedImageResult {
  payload: ImagePayload;
  originalBytes: number;
  strippedBytes: number;
  dataUrl: string;
}

/**
 * Validates MIME type, downscales to <= 1024px, and re-encodes through an HTML5 Canvas
 * so all EXIF, GPS, device serial, and camera metadata are completely stripped client-side.
 */
export async function stripExifAndDownscale(file: Blob): Promise<StrippedImageResult> {
  if (
    !IMAGE_CONSTRAINTS.allowedMimeTypes.includes(
      file.type as (typeof IMAGE_CONSTRAINTS.allowedMimeTypes)[number],
    )
  ) {
    throw new Error(`Unsupported image format "${file.type}". Use JPEG, PNG, or WebP.`);
  }

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await loadHtmlImage(bitmapUrl);
    return encodeCanvasImage(img, file.size);
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

/**
 * Captures a frame from a live HTMLVideoElement, downscales, and returns an EXIF-free payload.
 */
export function captureVideoFrameClean(
  video: HTMLVideoElement,
  maxDim: number = IMAGE_CONSTRAINTS.maxDimensionPx,
): StrippedImageResult {
  const srcWidth = video.videoWidth || 640;
  const srcHeight = video.videoHeight || 480;
  return encodeCanvasSource(video, srcWidth, srcHeight, maxDim, 0);
}

function encodeCanvasImage(img: HTMLImageElement, originalBytes: number): StrippedImageResult {
  const srcWidth = img.naturalWidth || img.width;
  const srcHeight = img.naturalHeight || img.height;
  return encodeCanvasSource(
    img,
    srcWidth,
    srcHeight,
    IMAGE_CONSTRAINTS.maxDimensionPx,
    originalBytes,
  );
}

function encodeCanvasSource(
  source: CanvasImageSource,
  srcWidth: number,
  srcHeight: number,
  maxDim: number,
  originalBytes: number,
): StrippedImageResult {
  const scale = Math.min(1, maxDim / Math.max(srcWidth, srcHeight, 1));
  const width = Math.max(64, Math.round(srcWidth * scale));
  const height = Math.max(64, Math.round(srcHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Unable to initialize 2D canvas for EXIF stripping.");
  }

  ctx.drawImage(source, 0, 0, width, height);
  const dataUrl = canvas.toDataURL("image/jpeg", IMAGE_CONSTRAINTS.jpegQuality);
  const base64 = dataUrl.replace(/^data:image\/jpeg;base64,/, "");
  const strippedBytes = Math.ceil((base64.length * 3) / 4);

  if (strippedBytes > IMAGE_CONSTRAINTS.maxBytes) {
    throw new Error("Image exceeds maximum 2 MB limit after downscaling.");
  }

  return {
    payload: {
      base64,
      mimeType: "image/jpeg",
      width,
      height,
      exifStripped: true,
    },
    originalBytes: originalBytes || strippedBytes,
    strippedBytes,
    dataUrl,
  };
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Failed to decode image file."));
    img.src = src;
  });
}
