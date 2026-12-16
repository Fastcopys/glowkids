import { NextResponse, type NextRequest } from "next/server";
import {
  getSessionCookieOptions,
  INSECURE_LAN_ORIGIN,
  SESSION_COOKIE_NAME,
} from "@/lib/session-cookie";

const CORS_ORIGIN = INSECURE_LAN_ORIGIN;
const CORS_METHODS = "GET, POST, PUT, PATCH, DELETE, OPTIONS";
const CORS_HEADERS = "Authorization, Content-Type";

function addCorsHeaders(response: NextResponse, request: NextRequest) {
  if (request.headers.get("origin") !== CORS_ORIGIN) return response;

  response.headers.set("Access-Control-Allow-Origin", CORS_ORIGIN);
  response.headers.set("Access-Control-Allow-Credentials", "true");
  response.headers.set("Access-Control-Allow-Methods", CORS_METHODS);
  response.headers.set("Access-Control-Allow-Headers", CORS_HEADERS);
  response.headers.set("Vary", "Origin");
  return response;
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/api/")) {
    if (request.method === "OPTIONS") {
      return addCorsHeaders(new NextResponse(null, { status: 204 }), request);
    }
    return addCorsHeaders(NextResponse.next(), request);
  }

  const portalLogin = pathname === "/portal-familias/login" || pathname === "/portal-terapeutas/login";
  const sessionToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const protectedRoute = pathname.startsWith("/admin") && pathname !== "/admin/login"
    || pathname.startsWith("/portal-familias") && !portalLogin
    || pathname.startsWith("/portal-terapeutas") && !portalLogin;

  if (protectedRoute && sessionToken) {
    const response = NextResponse.next();
    response.cookies.set(
      SESSION_COOKIE_NAME,
      sessionToken,
      getSessionCookieOptions(
        request.url,
        undefined,
        request.headers.get("origin") ?? request.headers.get("referer"),
      ),
    );
    return response;
  }

  if ((pathname.startsWith("/portal-familias") || pathname.startsWith("/portal-terapeutas")) && !portalLogin && !request.cookies.has(SESSION_COOKIE_NAME)) {
    const loginPath = pathname.startsWith("/portal-familias") ? "/portal-familias/login" : "/portal-terapeutas/login";
    const loginUrl = new URL(loginPath, request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (pathname.startsWith("/admin") && pathname !== "/admin/login" && !request.cookies.has(SESSION_COOKIE_NAME)) {
    const loginUrl = new URL("/admin/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    {
      source: "/api/:path*",
      has: [{ type: "header", key: "access-control-request-method" }],
    },
    "/admin/:path*",
    "/portal-familias/:path*",
    "/portal-terapeutas/:path*",
  ],
};
