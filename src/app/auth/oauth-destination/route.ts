import { NextRequest, NextResponse } from "next/server";
import { safeInternalPath } from "@/lib/auth/safe-internal-path";

const COOKIE_NAME = "mmwa_oauth_return";

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && origin !== request.nextUrl.origin) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  let body: { redirectTo?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (typeof body.redirectTo !== "string") {
    return NextResponse.json({ error: "A return path is required." }, { status: 400 });
  }

  const destination = safeInternalPath(body.redirectTo);
  if (destination === "/" && body.redirectTo !== "/") {
    return NextResponse.json({ error: "Invalid return path." }, { status: 400 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(COOKIE_NAME, destination, {
    httpOnly: true,
    secure: request.nextUrl.protocol === "https:",
    sameSite: "lax",
    path: "/",
    maxAge: 10 * 60,
  });
  return response;
}
