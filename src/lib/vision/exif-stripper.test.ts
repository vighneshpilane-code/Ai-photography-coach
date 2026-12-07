import { describe, expect, it, vi } from "vitest";
import { captureVideoFrameClean, stripExifAndDownscale } from "./exif-stripper";

describe("exif-stripper", () => {
  it("rejects unsupported MIME types", async () => {
    const badFile = new Blob(["hello"], { type: "image/gif" });
    await expect(stripExifAndDownscale(badFile)).rejects.toThrow("Unsupported image format");
  });

  it("downscales and strips EXIF via canvas re-encoding", async () => {
    const drawImage = vi.fn();
    const toDataURL = vi
      .fn()
      .mockReturnValue("data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/");

    vi.spyOn(document, "createElement").mockImplementation((tag: string) => {
      if (tag === "canvas") {
        return {
          width: 0,
          height: 0,
          getContext: () => ({ drawImage }),
          toDataURL,
        } as unknown as HTMLCanvasElement;
      }
      return document.createElement(tag);
    });

    const video = { videoWidth: 1920, videoHeight: 1080 } as HTMLVideoElement;
    const res = captureVideoFrameClean(video, 1024);

    expect(res.payload.exifStripped).toBe(true);
    expect(res.payload.mimeType).toBe("image/jpeg");
    expect(res.payload.width).toBe(1024);
    expect(res.payload.height).toBe(576);
    expect(drawImage).toHaveBeenCalledOnce();

    vi.restoreAllMocks();
  });

  it("strips EXIF from uploaded JPEG Blob via Image loader", async () => {
    const drawImage = vi.fn();
    const toDataURL = vi
      .fn()
      .mockReturnValue("data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/");

    const origCreateObjectURL = URL.createObjectURL;
    const origRevokeObjectURL = URL.revokeObjectURL;
    URL.createObjectURL = vi.fn().mockReturnValue("blob:mock-url");
    URL.revokeObjectURL = vi.fn();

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

    vi.spyOn(document, "createElement").mockImplementation((tag: string) => {
      if (tag === "canvas") {
        return {
          width: 0,
          height: 0,
          getContext: () => ({ drawImage }),
          toDataURL,
        } as unknown as HTMLCanvasElement;
      }
      return document.createElement(tag);
    });

    const blob = new Blob(["fake-jpeg"], { type: "image/jpeg" });
    const stripped = await stripExifAndDownscale(blob);
    expect(stripped.payload.exifStripped).toBe(true);
    expect(stripped.payload.width).toBe(800);

    globalThis.Image = origImage;
    URL.createObjectURL = origCreateObjectURL;
    URL.revokeObjectURL = origRevokeObjectURL;
    vi.restoreAllMocks();
  });
});
