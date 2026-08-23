"use client";

export type Session = { role: "ADMIN" | "STAFF"; name: string; email: string } | null;

export type MemberSession = { sessionToken: string; memberId?: string; memberType?: "INDIAN" | "OVERSEAS"; maskedIdentifier?: string } | null;

const AUTH_EVENT = "eventhora:authchange";

function notifyAuthChange() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(AUTH_EVENT));
}

function isValidSession(value: any): value is NonNullable<Session> {
  return (
    !!value &&
    typeof value === "object" &&
    (value.role === "ADMIN" || value.role === "STAFF") &&
    typeof value.name === "string" &&
    typeof value.email === "string"
  );
}

/**
 * JWTs expire server-side (1h for admin/staff) but localStorage keeps the
 * string forever. Decode the payload's `exp` so a dead token is treated as
 * logged out instead of failing every request with 401.
 */
function isTokenExpired(token: string): boolean {
  try {
    const part = token.split(".")[1];
    if (!part) return false;
    const payload = JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/")));
    if (typeof payload.exp !== "number") return false;
    return payload.exp * 1000 <= Date.now() - 30_000; // 30s clock-skew buffer
  } catch {
    return false;
  }
}

function isValidMemberSession(value: any): value is NonNullable<MemberSession> {
  return !!value && typeof value === "object" && typeof value.sessionToken === "string" && value.sessionToken.length > 0;
}

export function saveSession(token: string, s: NonNullable<Session>) {
  localStorage.setItem("accessToken", token);
  localStorage.setItem("session", JSON.stringify(s));
  notifyAuthChange();
}

export function getSession(): Session {
  if (typeof window === "undefined") return null;
  try {
    const token = localStorage.getItem("accessToken");
    const raw = localStorage.getItem("session");
    if (!token || isTokenExpired(token)) {
      // Token missing or expired — never leave an orphaned session behind.
      if (token || raw) {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("session");
        // Tell subscribed components (Navbar, pages) so the UI doesn't show a
        // half-logged-in mix of stale admin state and fresh guest state.
        notifyAuthChange();
      }
      return null;
    }
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!isValidSession(parsed)) {
      localStorage.removeItem("session");
      localStorage.removeItem("accessToken");
      notifyAuthChange();
      return null;
    }
    return parsed;
  } catch {
    localStorage.removeItem("session");
    return null;
  }
}

export function clearSession() {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("session");
  notifyAuthChange();
}

export function getMemberSession(): MemberSession {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem("memberSession");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!isValidMemberSession(parsed)) {
      localStorage.removeItem("memberSession");
      localStorage.removeItem("bookingCtx");
      notifyAuthChange();
      return null;
    }
    return parsed;
  } catch {
    localStorage.removeItem("memberSession");
    return null;
  }
}

export function saveMemberSession(s: NonNullable<MemberSession>) {
  localStorage.setItem("memberSession", JSON.stringify(s));
  notifyAuthChange();
}

export function clearMemberSession() {
  localStorage.removeItem("memberSession");
  localStorage.removeItem("bookingCtx");
  notifyAuthChange();
}

/**
 * Subscribe to auth state changes (same-tab save/clear + cross-tab storage events).
 * Returns an unsubscribe function.
 */
export function onAuthChange(cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (["accessToken", "session", "memberSession", "bookingCtx"].includes(e.key || "")) cb();
  };
  window.addEventListener(AUTH_EVENT, cb);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(AUTH_EVENT, cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function isLoggedIn(): boolean {
  return !!getSession() || !!getMemberSession();
}

export function requireStaffAuth(): Session {
  const session = getSession();
  if (!session || (session.role !== "STAFF" && session.role !== "ADMIN")) {
    return null;
  }
  return session;
}
