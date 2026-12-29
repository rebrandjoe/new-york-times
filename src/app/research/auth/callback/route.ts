import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { ADMIN_EMAIL } from "@/lib/constants";
import { researchPortalAuthorized } from "@/lib/portal/handoff";
import { createResearchAdminClient } from "@/lib/research/admin";
import { isResearchAuthCookie } from "@/lib/research/cookies";
import { researchDestination } from "@/lib/research/destination";
import { readResearchPublicConfig } from "@/lib/research/runtime-env";

function redirectToSignIn(request: NextRequest) {
  const response = NextResponse.redirect(
    new URL("/research/sign-in?redirectTo=%2Fresearch", request.nextUrl.origin),
    303
  );
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}

/**
 * Completes the one-time handoff on the Research Desk origin.
 * The token is a single-use Supabase magic link created by the signed-in
 * website administrator. Cookies are written onto this origin's response so
 * mobile browsers keep the session after the bounce.
 */
export async function GET(request: NextRequest) {
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const type = request.nextUrl.searchParams.get("type");
  if (!tokenHash || (type !== "email" && type !== "magiclink")) {
    return redirectToSignIn(request);
  }

  const config = readResearchPublicConfig(process.env);
  if (!config.ok) return redirectToSignIn(request);
  const { url, key, projectRef } = config;
  const admin = createResearchAdminClient();
  if (!admin) return redirectToSignIn(request);

  const destination = researchDestination(request.nextUrl.searchParams.get("next"));
  let response = NextResponse.redirect(new URL(destination, request.nextUrl.origin), 303);
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");

  const research = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll().filter((cookie) => isResearchAuthCookie(cookie.name, projectRef));
      },
      setAll(cookiesToSet) {
        const own = cookiesToSet.filter((cookie) => isResearchAuthCookie(cookie.name, projectRef));
        response = NextResponse.redirect(new URL(destination, request.nextUrl.origin), 303);
        response.headers.set("Cache-Control", "no-store");
        response.headers.set("Referrer-Policy", "no-referrer");
        own.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, { ...options, sameSite: "lax", secure: true, path: "/" });
        });
      },
    },
  });

  const firstType = type === "magiclink" ? "magiclink" : "email";
  const secondType = firstType === "magiclink" ? "email" : "magiclink";
  let verified = await research.auth.verifyOtp({ token_hash: tokenHash, type: firstType });
  if (verified.error || !verified.data.user) {
    verified = await research.auth.verifyOtp({ token_hash: tokenHash, type: secondType });
  }

  const user = verified.data.user;
  if (verified.error || !user || (user.email ?? "").trim().toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
    return redirectToSignIn(request);
  }

  if (user.app_metadata?.portal_admin !== true) {
    const updated = await admin.auth.admin.updateUserById(user.id, {
      app_metadata: { ...(user.app_metadata ?? {}), portal_admin: true },
    });
    if (updated.error || updated.data.user?.app_metadata?.portal_admin !== true) {
      return redirectToSignIn(request);
    }
  }

  if (!researchPortalAuthorized({ email: user.email, app_metadata: { ...(user.app_metadata ?? {}), portal_admin: true } })) {
    return redirectToSignIn(request);
  }

  return response;
}
