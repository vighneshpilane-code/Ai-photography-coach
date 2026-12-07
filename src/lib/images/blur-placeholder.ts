/**
 * Tiny inline SVG blur data URL (2x2 warm cinematic gradient) so Next/Image renders
 * instant blur placeholders without blocking LCP or layout shift.
 */
export const CINEMATIC_BLUR_DATA_URL =
  "data:image/svg+xml;base64," +
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 6"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#2a1a2e"/><stop offset="50%" stop-color="#19162b"/><stop offset="100%" stop-color="#12182b"/></linearGradient></defs><rect width="8" height="6" fill="url(#g)"/></svg>`,
  ).toString("base64");
