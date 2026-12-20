import { NextResponse, type NextRequest } from "next/server";
import {
  getLandingPage,
  isRouteAllowed,
} from "./lib/rbac";
import {
  parseSessionCookie,
  SESSION_COOKIE_NAME,
} from "./lib/session-cookie";

function isStaticAsset(pathname: string): boolean {
  return (
    pathname.startsWith("/_next/") ||
    pathname.startsWith("/evidence/") ||
    pathname.startsWith("/api/auth/") ||
    pathname.startsWith("/api/proxy/") ||
    pathname === "/favicon.ico" ||
    /\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map)$/i.test(pathname)
  );
}

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (isStaticAsset(pathname)) {
    return NextResponse.next();
  }

  const rawCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const parsed = parseSessionCookie(rawCookie);

  // Public auth & welcome pages: redirect already-authenticated users to their role landing page
  if (
    pathname === "/" ||
    pathname === "/login" ||
    pathname.startsWith("/login/") ||
    pathname === "/account-recovery"
  ) {
    if (parsed.status === "valid" && pathname !== "/account-recovery") {
      const target = new URL(getLandingPage(parsed.session.user.role), request.url);
      return NextResponse.redirect(target);
    }
    const response = NextResponse.next();
    if (parsed.status === "expired") {
      response.cookies.delete(SESSION_COOKIE_NAME);
    }
    return response;
  }

  // Missing or expired session -> redirect to /login?next=<path>
  if (parsed.status !== "valid") {
    const loginUrl = new URL("/login", request.url);
    if (pathname !== "/") {
      loginUrl.searchParams.set("next", `${pathname}${search}`);
    }
    if (parsed.status === "expired") {
      loginUrl.searchParams.set("expired", "1");
    }
    const response = NextResponse.redirect(loginUrl);
    if (parsed.status === "expired") {
      response.cookies.delete(SESSION_COOKIE_NAME);
    }
    return response;
  }

  const role = parsed.session.user.role;

  // Root redirects to the authenticated user's landing page
  if (pathname === "/") {
    const landing = new URL(getLandingPage(role), request.url);
    return NextResponse.redirect(landing);
  }

  // Fallback unauthorized route is accessible to any logged-in user
  if (pathname === "/unauthorized") {
    const response = NextResponse.next();
    response.headers.set(
      "Cache-Control",
      "no-store, no-cache, must-revalidate, private"
    );
    return response;
  }

  // Enforce role permissions on protected routes
  if (!isRouteAllowed(pathname, role)) {
    const landing = new URL(getLandingPage(role), request.url);
    landing.searchParams.set("denied", "1");
    return NextResponse.redirect(landing);
  }

  const response = NextResponse.next();
  // Prevent bfcache from showing protected pages after sign-out via Back button
  response.headers.set(
    "Cache-Control",
    "no-store, no-cache, must-revalidate, private"
  );
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
