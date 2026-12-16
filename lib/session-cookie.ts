export const INSECURE_LAN_ORIGIN = "http://192.168.100.246:3000";
export const SESSION_COOKIE_NAME = "glowkids_admin_session";
export const SESSION_DURATION_MS = 60 * 60 * 1000;

export function shouldUseSecureSessionCookie(requestUrl: string, requestOrigin?: string | null) {
  const isLanOrigin = [requestUrl, requestOrigin].some((value) => {
    if (!value) return false;
    try {
      return new URL(value).origin === INSECURE_LAN_ORIGIN;
    } catch {
      return false;
    }
  });

  // This LAN origin uses HTTP; all other production origins remain HTTPS-only.
  return process.env.NODE_ENV === "production"
    && !isLanOrigin;
}

export function getSessionCookieOptions(
  requestUrl: string,
  expiresAt = new Date(Date.now() + SESSION_DURATION_MS),
  requestOrigin?: string | null,
) {
  return {
    httpOnly: true,
    secure: shouldUseSecureSessionCookie(requestUrl, requestOrigin),
    sameSite: "lax" as const,
    path: "/",
    expires: expiresAt,
  };
}
