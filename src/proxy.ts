import { type NextRequest } from "next/server";
import { isResearchPath } from "@/lib/research/destination";
import { updateResearchSession } from "@/lib/research/session";
import { updateSession } from "@/lib/supabase/middleware";

/**
 * Session refresh is expensive (Supabase getUser on every matched request).
 * Only run it where auth actually matters — admin, account, auth flows, and
 * payment returns. Public pages stay fully cacheable and use almost no Active CPU.
 *
 * `/research` uses a separate Supabase project. Those requests must not enter
 * `updateSession()`, which refreshes the live website session.
 */
export function proxy(request: NextRequest) {
  if (isResearchPath(request.nextUrl.pathname)) {
    return updateResearchSession(request);
  }
  return updateSession(request);
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/admin-portal",
    "/admin-portal/:path*",
    "/account/:path*",
    "/sign-in",
    "/sign-up",
    "/forgot-password",
    "/reset-password",
    "/auth/:path*",
    "/api/admin/:path*",
    "/api/checkout/:path*",
    "/api/paystack/:path*",
    "/premium/confirm",
    "/preview/:path*",
    "/research",
    "/research/:path*",
  ],
};
