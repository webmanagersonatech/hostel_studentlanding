/**
 * The login token lives in localStorage (NOT in cookies).
 * A separate key from the hostel staff panel, so both can be open in one browser.
 */
const TOKEN_KEY = "hostel_student_token";

export const AUTH_EXPIRED_EVENT = "hostel-student-auth-expired";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function saveToken(token: string) {
  window.localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  try {
    window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
}

/** Reads the payload of the JWT. The server checks the token on every request; this is only to skip calls with an expired one. */
export function decodeToken(token?: string | null): { id?: string; role?: string; exp?: number } | null {
  if (!token) return null;
  try {
    const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(window.atob(part));
  } catch {
    return null;
  }
}

/** true when a student token is stored and has not expired. */
export function hasValidToken(): boolean {
  const p = decodeToken(getToken());
  if (!p?.id || p.role !== "student") return false;
  return !p.exp || p.exp * 1000 > Date.now();
}
