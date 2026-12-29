import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isResearchAuthCookie } from "./cookies";
import { readResearchPublicConfig } from "./runtime-env";

/**
 * Refresh only the Research Desk session.
 * Does not call the website session helper and ignores every cookie
 * that does not belong to the Research Desk project.
 */
export async function updateResearchSession(request: NextRequest) {
  const config = readResearchPublicConfig(process.env);
  if (!config.ok) {
    return NextResponse.next({ request });
  }
  const { url, key, projectRef } = config;

  const pathname = request.nextUrl.pathname;
  request.headers.set("x-research-pathname", pathname);

  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll().filter((cookie) => isResearchAuthCookie(cookie.name, projectRef));
      },
      setAll(cookiesToSet) {
        const own = cookiesToSet.filter((cookie) => isResearchAuthCookie(cookie.name, projectRef));
        own.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        own.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  await supabase.auth.getUser();
  return response;
}