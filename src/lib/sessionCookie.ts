/**
 * sessionCookie.ts — first-party cookie mirror of the Supabase access token.
 *
 * supabase-js keeps the canonical session in localStorage, which a server-rendered
 * route such as /admin/templates cannot read. The browser therefore copies the
 * access token into an origin-scoped cookie that the server can parse and verify.
 *
 * The cookie carries a real JWT issued by Supabase; it is NOT a trust decision.
 * The server still validates the token with Supabase and re-checks admin membership.
 */

export const AUTH_COOKIE_NAME = "mm-auth-token";
/** One Supabase access-token lifetime (seconds). */
export const AUTH_COOKIE_MAX_AGE = 60 * 60;

/** Serializes the Set-Cookie value that mirrors an access token. */
export function serializeAuthCookie(
  accessToken: string,
  maxAgeSeconds: number = AUTH_COOKIE_MAX_AGE,
  secure = false
): string {
  const parts = [
    `${AUTH_COOKIE_NAME}=${encodeURIComponent(accessToken)}`,
    "Path=/",
    `Max-Age=${Math.max(0, Math.floor(maxAgeSeconds))}`,
    "SameSite=Lax",
  ];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

/** Serializes a cookie that immediately expires the mirror. */
export function serializeClearAuthCookie(secure = false): string {
  const parts = [`${AUTH_COOKIE_NAME}=`, "Path=/", "Max-Age=0", "SameSite=Lax"];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

/**
 * Extracts and shape-checks the access token from a raw Cookie header.
 * Returns null for missing, empty or non-JWT values (a JWT has three dot-separated parts).
 */
export function readAuthToken(cookieHeader: string | null | undefined): string | null {
  if (!cookieHeader) return null;

  for (const part of cookieHeader.split(";")) {
    const separator = part.indexOf("=");
    if (separator === -1) continue;
    if (part.slice(0, separator).trim() !== AUTH_COOKIE_NAME) continue;

    let value = part.slice(separator + 1).trim();
    try {
      value = decodeURIComponent(value);
    } catch {
      return null;
    }
    if (!value) return null;

    const segments = value.split(".");
    if (segments.length !== 3 || segments.some((segment) => segment.length === 0)) {
      return null;
    }
    return value;
  }

  return null;
}

/** Mirrors an access token into the guard cookie. Returns false when cookies are unavailable. */
export function writeAuthCookie(
  accessToken: string,
  maxAgeSeconds?: number
): boolean {
  if (typeof document === "undefined" || !accessToken) return false;
  try {
    const secure = typeof location !== "undefined" && location.protocol === "https:";
    document.cookie = serializeAuthCookie(accessToken, maxAgeSeconds, secure);
    return true;
  } catch {
    return false;
  }
}

/** Expires the guard cookie. */
export function clearAuthCookie(): void {
  if (typeof document === "undefined") return;
  try {
    const secure = typeof location !== "undefined" && location.protocol === "https:";
    document.cookie = serializeClearAuthCookie(secure);
  } catch {}
}
