import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeInternalPath } from "@/lib/auth/safe-internal-path";

const RETURN_COOKIE = "mmwa_oauth_return";

function redirectAndClearCookie(origin: string, destination: string) {
  const response = NextResponse.redirect(new URL(destination, origin));
  response.cookies.set(RETURN_COOKIE, "", {
    httpOnly: true,
    secure: origin.startsWith("https://"),
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}

/** Completes OAuth and returns to the requested same-origin destination.
 * The short-lived HTTP-only cookie is a fallback when an intermediary drops
 * the redirectTo query parameter. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const oauthError = searchParams.get("error_description") ?? searchParams.get("error");
  const cookieDestination = request.cookies.get(RETURN_COOKIE)?.value;
  const rawDestination = searchParams.get("redirectTo") ?? cookieDestination;
  const destination = safeInternalPath(rawDestination);

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return redirectAndClearCookie(origin, destination);
    }
    return redirectAndClearCookie(
      origin,
      `/sign-in?authError=${encodeURIComponent(error.message)}`
    );
  }

  if (oauthError) {
    return redirectAndClearCookie(
      origin,
      `/sign-in?authError=${encodeURIComponent(oauthError)}`
    );
  }

  return redirectAndClearCookie(origin, "/sign-in");
}
