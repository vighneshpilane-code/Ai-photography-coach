"use client";

import { INDEXEDDB_CONFIG } from "@/lib/constants";
import { clearAuthSession } from "@/lib/auth/client-session";
import type { ConsentState, UserProfile } from "@/lib/safety/schemas";

export const DEFAULT_CONSENT: ConsentState = {
  cameraAllowed: false,
  microphoneAllowed: false,
  sendFramesToAi: false,
  consentedAt: null,
};

export const DEFAULT_PROFILE: UserProfile = {
  skillLevel: "beginner",
  style: "cinematic",
  deviceType: "smartphone",
  goal: "Natural portraits & travel stories",
  preferredLocale: "en",
  voiceGuidance: false,
  styleDnaTags: ["warm-shadows", "clean-frames"],
};

function openCoachDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable"));
      return;
    }

    const request = indexedDB.open(INDEXEDDB_CONFIG.dbName, INDEXEDDB_CONFIG.dbVersion);

    request.onupgradeneeded = () => {
      const db = request.result;
      for (const storeName of Object.values(INDEXEDDB_CONFIG.stores)) {
        if (!db.objectStoreNames.contains(storeName)) {
          db.createObjectStore(storeName);
        }
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("IndexedDB open failed"));
  });
}

async function idbGet<T>(storeName: string, key: string): Promise<T | null> {
  try {
    const db = await openCoachDatabase();
    return await new Promise<T | null>((resolve) => {
      const tx = db.transaction(storeName, "readonly");
      const store = tx.objectStore(storeName);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
      req.onerror = () => resolve(null);
      tx.oncomplete = () => db.close();
    });
  } catch {
    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem(`${storeName}:${key}`);
        return raw ? (JSON.parse(raw) as T) : null;
      } catch {
        return null;
      }
    }
    return null;
  }
}

async function idbSet<T>(storeName: string, key: string, value: T): Promise<void> {
  try {
    const db = await openCoachDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, "readwrite");
      const store = tx.objectStore(storeName);
      store.put(value, key);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(`${storeName}:${key}`, JSON.stringify(value));
    }
  }
}

export async function loadConsentState(): Promise<ConsentState> {
  return (
    (await idbGet<ConsentState>(INDEXEDDB_CONFIG.stores.consent, "current")) ?? DEFAULT_CONSENT
  );
}

export async function saveConsentState(consent: ConsentState): Promise<void> {
  await idbSet(INDEXEDDB_CONFIG.stores.consent, "current", consent);
}

export async function loadUserProfile(): Promise<UserProfile> {
  return (await idbGet<UserProfile>(INDEXEDDB_CONFIG.stores.profile, "current")) ?? DEFAULT_PROFILE;
}

export async function saveUserProfile(profile: UserProfile): Promise<void> {
  await idbSet(INDEXEDDB_CONFIG.stores.profile, "current", profile);
}

/**
 * Deletes all local IndexedDB stores, localStorage keys, and session storage.
 */
export async function deleteAllLocalData(): Promise<void> {
  clearAuthSession();
  if (typeof window !== "undefined") {
    if (typeof window.localStorage?.clear === "function") {
      window.localStorage.clear();
    }
    if (typeof window.sessionStorage?.clear === "function") {
      window.sessionStorage.clear();
    }
  }

  if (typeof indexedDB !== "undefined") {
    await new Promise<void>((resolve) => {
      const req = indexedDB.deleteDatabase(INDEXEDDB_CONFIG.dbName);
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
      req.onblocked = () => resolve();
    });
  }
}
