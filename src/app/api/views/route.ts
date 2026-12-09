import { createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";
import { createPublicClient } from "@/lib/supabase/public";

const BOT_UA =
  /bot|crawler|spider|slurp|facebookexternalhit|linkedinbot|twitterbot|bingpreview|pingdom|uptimerobot|headlesschrome|preview/i;

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function hashVisitor(raw: string): string {
  const salt = process.env.VIEW_HASH_SALT || process.env.CRON_SECRET || "mmwa-views";
  return createHash("sha256").update(`${salt}:${raw}`).digest("hex").slice(0, 32);
}

/**
 * Record a single article view.
 * Body: { articleId: string, visitorId: string }
 * - visitorId is a client-generated UUID (localStorage); we store only a salted hash.
 * - Deduped per article + visitor + UTC day via unique index.
 */
export async function POST(request: NextRequest) {
  const ua = request.headers.get("user-agent") ?? "";
  if (!ua || BOT_UA.test(ua)) {
    return NextResponse.json({ ok: true, skipped: "bot" });
  }

  let body: { articleId?: string; visitorId?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  const articleId = String(body.articleId ?? "").trim();
  const visitorId = String(body.visitorId ?? "").trim();

  if (!UUID_RE.test(articleId) || !UUID_RE.test(visitorId)) {
    return NextResponse.json({ error: "invalid ids" }, { status: 400 });
  }

  // Confirm article is publicly visible before counting.
  const publicClient = createPublicClient();
  const now = new Date().toISOString();
  const { data: article } = await publicClient
    .from("articles")
    .select("id")
    .eq("id", articleId)
    .or(
      `and(status.eq.published,publication_date.lte.${now}),and(status.eq.scheduled,scheduled_at.lte.${now})`
    )
    .maybeSingle();

  if (!article) {
    return NextResponse.json({ ok: true, skipped: "unpublished" });
  }

  const visitorHash = hashVisitor(visitorId);

  try {
    const supabase = createServiceClient();
    const { error } = await supabase.from("article_views").insert({
      article_id: articleId,
      visitor_hash: visitorHash,
    });

    if (error) {
      // Unique violation = already counted today for this visitor/article.
      if (error.code === "23505") {
        return NextResponse.json({ ok: true, deduped: true });
      }
      console.error("[views] insert failed", error.message);
      return NextResponse.json({ error: "unavailable" }, { status: 503 });
    }

    return NextResponse.json({ ok: true, recorded: true });
  } catch (err) {
    console.error("[views]", err);
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}
