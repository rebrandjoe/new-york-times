import { NextResponse, type NextRequest } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";

export const dynamic = "force-dynamic";

function publicVisibilityFilter(): string {
  const now = new Date().toISOString();
  return `and(status.eq.published,publication_date.lte.${now}),and(status.eq.scheduled,scheduled_at.lte.${now})`;
}

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (q.length < 1 || q.length > 80) {
    return NextResponse.json({ titles: [] });
  }

  const supabase = await createPublicClient();
  const { data, error } = await supabase
    .from("articles")
    .select("title")
    .or(publicVisibilityFilter())
    .ilike("title", `%${q}%`)
    .order("publication_date", { ascending: false })
    .limit(6);

  if (error || !data) {
    return NextResponse.json({ titles: [] });
  }

  const titles = [...new Set(data.map((row) => String(row.title).trim()).filter(Boolean))];
  return NextResponse.json({ titles });
}
