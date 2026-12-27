import { NextResponse } from "next/server";

/** Preview-only presence check. Returns booleans, never values. */
export async function GET() {
  if (process.env.VERCEL_ENV === "production") {
    return NextResponse.json({ ok: false }, { status: 404 });
  }
  return NextResponse.json({
    researchServiceRole: Boolean(process.env.RESEARCH_SUPABASE_SERVICE_ROLE_KEY),
    researchUrl: Boolean(process.env.NEXT_PUBLIC_RESEARCH_SUPABASE_URL),
    researchPublishable: Boolean(process.env.NEXT_PUBLIC_RESEARCH_SUPABASE_PUBLISHABLE_KEY),
    liveServiceRole: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
    env: process.env.VERCEL_ENV ?? "unknown",
  });
}
