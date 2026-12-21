import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const clerkConfigured = Boolean(
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.startsWith("pk_"),
);

const isProtectedRoute = createRouteMatcher(["/dashboard(.*)", "/admin(.*)"]);

// The browser talks to Convex over HTTPS and a WebSocket on the same host.
function convexOrigins(): string[] {
  const raw = process.env.NEXT_PUBLIC_CONVEX_URL;
  if (!raw) return [];
  try {
    const url = new URL(raw);
    return [url.origin, `wss://${url.host}`];
  } catch {
    return [];
  }
}

// Report-only until it has been exercised against the real Clerk + Convex
// deployment; set CSP_MODE=enforce to start blocking. See SECURITY.md.
const cspReportOnly = process.env.CSP_MODE !== "enforce";

export default clerkConfigured
  ? clerkMiddleware(
      async (auth, req) => {
        if (isProtectedRoute(req)) {
          await auth.protect();
        }
      },
      {
        contentSecurityPolicy: {
          reportOnly: cspReportOnly,
          directives: {
            "connect-src": convexOrigins(),
            "img-src": ["'self'", "data:", "https://img.clerk.com"],
            "frame-ancestors": ["'none'"],
            "object-src": ["'none'"],
            "base-uri": ["'self'"],
            "form-action": ["'self'"],
          },
        },
      },
    )
  : function proxy() {
      return NextResponse.next();
    };

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
    "/__clerk/(.*)",
  ],
};
