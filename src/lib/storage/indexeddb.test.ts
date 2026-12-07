import { describe, expect, it } from "vitest";
import {
  DEFAULT_CONSENT,
  DEFAULT_PROFILE,
  deleteAllLocalData,
  loadConsentState,
  loadUserProfile,
  saveConsentState,
  saveUserProfile,
} from "./indexeddb";

describe("indexeddb storage fallback", () => {
  it("saves, loads, and wipes consent and profile using localStorage fallback in jsdom", async () => {
    await deleteAllLocalData();
    expect(await loadConsentState()).toEqual(DEFAULT_CONSENT);
    expect(await loadUserProfile()).toEqual(DEFAULT_PROFILE);

    await saveConsentState({
      cameraAllowed: true,
      microphoneAllowed: false,
      sendFramesToAi: true,
      consentedAt: "2026-12-08T00:00:00Z",
    });
    await saveUserProfile({ ...DEFAULT_PROFILE, skillLevel: "pro", style: "vibrant" });

    const c = await loadConsentState();
    const p = await loadUserProfile();
    expect(c.cameraAllowed).toBe(true);
    expect(p.skillLevel).toBe("pro");

    await deleteAllLocalData();
    expect(await loadConsentState()).toEqual(DEFAULT_CONSENT);
  });

  it("uses native indexedDB when available", async () => {
    const storeMap = new Map<string, unknown>();
    const mockDb = {
      objectStoreNames: { contains: () => false },
      createObjectStore: () => {},
      close: () => {},
      transaction: () => {
        const tx = {
          oncomplete: null as (() => void) | null,
          onerror: null as (() => void) | null,
          objectStore: () => ({
            get: (k: string) => {
              const req = {
                result: storeMap.get(k),
                onsuccess: null as (() => void) | null,
                onerror: null as (() => void) | null,
              };
              setTimeout(() => {
                req.onsuccess?.();
                tx.oncomplete?.();
              }, 0);
              return req;
            },
            put: (v: unknown, k: string) => {
              storeMap.set(k, v);
              setTimeout(() => tx.oncomplete?.(), 0);
            },
          }),
        };
        return tx;
      },
    };

    const origIdb = globalThis.indexedDB;
    Object.defineProperty(globalThis, "indexedDB", {
      configurable: true,
      value: {
        open: () => {
          const req = {
            result: mockDb,
            onupgradeneeded: null as (() => void) | null,
            onsuccess: null as (() => void) | null,
            onerror: null as (() => void) | null,
          };
          setTimeout(() => {
            req.onupgradeneeded?.();
            req.onsuccess?.();
          }, 0);
          return req;
        },
        deleteDatabase: () => {
          const req = {
            onsuccess: null as (() => void) | null,
            onerror: null as (() => void) | null,
            onblocked: null as (() => void) | null,
          };
          setTimeout(() => req.onsuccess?.(), 0);
          return req;
        },
      },
    });

    await saveUserProfile({ ...DEFAULT_PROFILE, skillLevel: "intermediate" });
    const loaded = await loadUserProfile();
    expect(loaded.skillLevel).toBe("intermediate");
    await deleteAllLocalData();

    Object.defineProperty(globalThis, "indexedDB", { configurable: true, value: origIdb });
  });
});
