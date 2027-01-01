import { NextResponse, type NextRequest } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";

export const dynamic = "force-dynamic";

function publicVisibilityFilter(): string {
  const now = new Date().toISOString();
  return `and(status.eq.published,publication_date.lte.${now}),and(status.eq.scheduled,scheduled_at.lte.${now})`;
}

function terms(query: string): string[] {
  return [...new Set(
    query
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .map((term) => term.trim())
      .filter((term) => term.length >= 2)
  )];
}

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  const words = terms(q);
  if (q.length < 1 || q.length > 160 || words.length === 0) {
    return NextResponse.json({ titles: [] });
  }

  const supabase = await createPublicClient();
  const { data, error } = await supabase
    .from("articles")
    .select("title")
    .or(publicVisibilityFilter())
    .order("publication_date", { ascending: false })
    .limit(120);

  if (error || !data) {
    return NextResponse.json({ titles: [] });
  }

  const titles = data
    .map((row) => String(row.title).trim())
    .filter(Boolean)
    .filter((title) => {
      const haystack = title.toLowerCase();
      return words.every((word) => haystack.includes(word));
    })
    .slice(0, 6);

  return NextResponse.json({ titles: [...new Set(titles)] });
}
