import { NextResponse, type NextRequest } from "next/server";

/**
 * Adds `Cache-Control: no-store, private` on admin, auth, and notification routes.
 * Public citizen reporting (`/report`) is intentionally open for the hackathon demo
 * without login or SMS OTP.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const response = NextResponse.next();

  if (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/api/auth/") ||
    pathname.startsWith("/api/notifications")
  ) {
    response.headers.set("Cache-Control", "no-store, private");
  }

  return response;
}

export const config = {
  matcher: ["/admin/:path*", "/api/auth/:path*", "/api/notifications/:path*"],
};
