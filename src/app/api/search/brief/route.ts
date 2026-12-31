import { NextResponse, type NextRequest } from "next/server";
import { searchBrief } from "@/lib/search/brief";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const cache = new Map<string, { at: number; body: unknown }>();
const TTL_MS = 30 * 60 * 1000;

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q")?.replace(/\s+/g, " ").trim() ?? "";
  if (q.length < 2 || q.length > 180) {
    return NextResponse.json({ ok: false, message: "Type at least 2 characters to search." }, { status: 400 });
  }

  const key = q.toLowerCase();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) {
    return NextResponse.json(hit.body, {
      headers: { "Cache-Control": "public, max-age=1800" },
    });
  }

  const brief = await searchBrief(q);
  cache.set(key, { at: Date.now(), body: brief });
  if (cache.size > 200) {
    const oldest = [...cache.entries()].sort((a, b) => a[1].at - b[1].at)[0];
    if (oldest) cache.delete(oldest[0]);
  }

  return NextResponse.json(brief, {
    headers: { "Cache-Control": "public, max-age=1800" },
  });
}
