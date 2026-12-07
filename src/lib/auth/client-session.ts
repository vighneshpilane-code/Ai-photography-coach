export interface AuthSession {
  identifier: string;
  displayName: string;
  authenticatedAt: string;
  mode: "otp" | "guest";
}

const SESSION_STORAGE_KEY = "photocoach_auth_session";

export function deriveDisplayName(identifier: string): string {
  const clean = identifier.trim();
  const atIdx = clean.indexOf("@");
  if (atIdx > 0) {
    return clean.slice(0, atIdx);
  }
  return clean.length > 4 ? `Photographer •${clean.slice(-4)}` : clean;
}

export function loadAuthSession(): AuthSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AuthSession) : null;
  } catch {
    return null;
  }
}

export function saveAuthSession(session: AuthSession): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    window.dispatchEvent(new Event("photocoach-auth-change"));
  } catch {
    // ignore storage quota failures
  }
}

export function clearAuthSession(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
    window.dispatchEvent(new Event("photocoach-auth-change"));
  } catch {
    // ignore
  }
}
