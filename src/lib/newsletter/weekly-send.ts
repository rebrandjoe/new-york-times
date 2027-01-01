import { createServiceClient, isServiceRoleConfigured } from "@/lib/supabase/service";
import { sendTransactionalEmail } from "@/lib/email/send";
import { weeklyBriefingEmail } from "@/lib/email/templates";
import { createBeehiivWeeklyPost } from "@/lib/email/beehiiv";
import { ARTICLE_SELECT, mapRowToCmsArticle, type RawArticleRow } from "@/lib/cms/mappers";
import type { CmsArticle } from "@/lib/cms/types";
import { formatNairobiRange, weekWindowForSend, type WeekWindow } from "./week";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://josephmmwa.com";

export type WeeklyArticleCard = {
  id: string;
  title: string;
  excerpt: string;
  href: string;
  imageUrl: string | null;
};

export type WeeklyPreview = {
  week: WeekWindow;
  rangeLabel: string;
  subject: string;
  articles: WeeklyArticleCard[];
  alreadySent: boolean;
  autoSendEnabled: boolean;
};

function toCard(article: CmsArticle): WeeklyArticleCard {
  const excerpt =
    article.excerpt?.trim() ||
    article.seoDescription?.trim() ||
    "Read the full story on The Mmwa Health Network.";
  return {
    id: article.id,
    title: article.title,
    excerpt: excerpt.slice(0, 280),
    href: `${SITE_URL}/article/${article.slug}`,
    imageUrl: article.featuredImage?.url ?? null,
  };
}

export async function fetchWeekArticles(week: WeekWindow): Promise<CmsArticle[]> {
  if (!isServiceRoleConfigured()) return [];
  const supabase = createServiceClient();
  const now = new Date().toISOString();

  const { data, error } = await supabase
    .from("articles")
    .select(ARTICLE_SELECT)
    .eq("status", "published")
    .lte("publication_date", now)
    .gte("publication_date", week.start.toISOString())
    .lt("publication_date", week.end.toISOString())
    .order("publication_date", { ascending: false });

  if (error) {
    console.error("[weekly-newsletter] article query failed", error.message);
    return [];
  }

  return ((data ?? []) as unknown as RawArticleRow[]).map(mapRowToCmsArticle);
}

export async function getWeeklyPreview(ref = new Date()): Promise<WeeklyPreview> {
  const week = weekWindowForSend(ref);
  const articles = (await fetchWeekArticles(week)).map(toCard);
  const rangeLabel = formatNairobiRange(week.start, week.end);
  const subject = `The MMWA Briefing – Weekly Edition`;

  let alreadySent = false;
  let autoSendEnabled = true;

  if (isServiceRoleConfigured()) {
    const supabase = createServiceClient();
    const { data: edition } = await supabase
      .from("newsletter_editions")
      .select("status")
      .eq("week_key", week.weekKey)
      .maybeSingle();
    alreadySent = edition?.status === "sent";

    const { data: settings } = await supabase
      .from("newsletter_settings")
      .select("auto_send_enabled")
      .eq("id", 1)
      .maybeSingle();
    if (settings && typeof settings.auto_send_enabled === "boolean") {
      autoSendEnabled = settings.auto_send_enabled;
    }
  }

  return { week, rangeLabel, subject, articles, alreadySent, autoSendEnabled };
}

async function listConfirmedSubscribers(): Promise<{ email: string; token: string }[]> {
  const supabase = createServiceClient();

  const primary = await supabase
    .from("newsletter_subscribers")
    .select("email, confirm_token, unsubscribe_token, confirmed_at, unsubscribed_at, status")
    .not("confirmed_at", "is", null)
    .is("unsubscribed_at", null);

  if (!primary.error && primary.data) {
    return primary.data
      .filter((r) => r.email && (r.unsubscribe_token || r.confirm_token) && r.status !== "unsubscribed")
      .map((r) => ({
        email: r.email as string,
        token: String(r.unsubscribe_token || r.confirm_token),
      }));
  }

  const fallback = await supabase
    .from("newsletter_subscribers")
    .select("email, confirm_token, unsubscribe_token, status")
    .eq("status", "confirmed");

  if (fallback.error || !fallback.data) {
    console.error(
      "[weekly-newsletter] subscribers query failed",
      primary.error?.message,
      fallback.error?.message
    );
    return [];
  }

  return fallback.data
    .filter((r) => r.email && (r.unsubscribe_token || r.confirm_token))
    .map((r) => ({
      email: r.email as string,
      token: String(r.unsubscribe_token || r.confirm_token),
    }));
}

export type SendWeeklyResult = {
  ok: boolean;
  skipped?: string;
  weekKey: string;
  articleCount: number;
  recipientCount: number;
  successCount: number;
  failureCount: number;
  beehiivPostId?: string;
  error?: string;
};

export async function sendWeeklyBriefing(options: {
  triggeredBy: "cron" | "admin" | "test";
  testTo?: string;
  force?: boolean;
  ref?: Date;
}): Promise<SendWeeklyResult> {
  if (!isServiceRoleConfigured()) {
    return {
      ok: false,
      weekKey: "",
      articleCount: 0,
      recipientCount: 0,
      successCount: 0,
      failureCount: 0,
      error: "service_role_not_configured",
    };
  }

  const supabase = createServiceClient();
  const week = weekWindowForSend(options.ref ?? new Date());
  const articlesCms = await fetchWeekArticles(week);
  const articles = articlesCms.map(toCard);
  const rangeLabel = formatNairobiRange(week.start, week.end);
  const subject = "The MMWA Briefing – Weekly Edition";
  const intro = `Here is The MMWA Briefing for ${rangeLabel}, featuring the main stories that shaped health and healthcare in Kenya, across Africa and around the world this week.`;

  if (articles.length === 0 && options.triggeredBy !== "test") {
    await supabase.from("newsletter_editions").upsert(
      {
        week_key: week.weekKey,
        week_start: week.start.toISOString(),
        week_end: week.end.toISOString(),
        status: "skipped",
        article_ids: [],
        subject,
        triggered_by: options.triggeredBy,
        error_message: "No published articles in this week",
      },
      { onConflict: "week_key" }
    );
    return {
      ok: true,
      skipped: "no_articles",
      weekKey: week.weekKey,
      articleCount: 0,
      recipientCount: 0,
      successCount: 0,
      failureCount: 0,
    };
  }

  if (options.triggeredBy === "test" && options.testTo) {
    let testToken = "";
    const { data: self } = await supabase
      .from("newsletter_subscribers")
      .select("unsubscribe_token, confirm_token")
      .eq("email", options.testTo)
      .maybeSingle();
    testToken = String(self?.unsubscribe_token || self?.confirm_token || "");
    const unsub = testToken
      ? `${SITE_URL}/newsletter/unsubscribe?token=${encodeURIComponent(testToken)}`
      : `${SITE_URL}/newsletter/unsubscribe`;

    const content = weeklyBriefingEmail({
      articles,
      rangeLabel,
      unsubscribeUrl: unsub,
    });
    const { sent } = await sendTransactionalEmail({
      to: options.testTo,
      subject: `[TEST] ${subject}`,
      ...content,
    });
    return {
      ok: sent,
      weekKey: week.weekKey,
      articleCount: articles.length,
      recipientCount: 1,
      successCount: sent ? 1 : 0,
      failureCount: sent ? 0 : 1,
      error: sent ? undefined : "test_send_failed",
    };
  }

  if (!options.force) {
    const { data: existing } = await supabase
      .from("newsletter_editions")
      .select("status")
      .eq("week_key", week.weekKey)
      .maybeSingle();
    if (existing?.status === "sent" || existing?.status === "sending") {
      return {
        ok: true,
        skipped: existing.status === "sent" ? "already_sent" : "in_progress",
        weekKey: week.weekKey,
        articleCount: articles.length,
        recipientCount: 0,
        successCount: 0,
        failureCount: 0,
      };
    }
  }

  const { error: claimErr } = await supabase.from("newsletter_editions").upsert(
    {
      week_key: week.weekKey,
      week_start: week.start.toISOString(),
      week_end: week.end.toISOString(),
      status: "sending",
      article_ids: articles.map((a) => a.id),
      subject,
      triggered_by: options.triggeredBy,
      error_message: null,
    },
    { onConflict: "week_key" }
  );

  if (claimErr) {
    console.error("[weekly-newsletter] claim failed", claimErr.message);
    return {
      ok: false,
      weekKey: week.weekKey,
      articleCount: articles.length,
      recipientCount: 0,
      successCount: 0,
      failureCount: 0,
      error: claimErr.message,
    };
  }

  const subscribers = await listConfirmedSubscribers();
  let successCount = 0;
  let failureCount = 0;

  for (const sub of subscribers) {
    const unsubscribeUrl = `${SITE_URL}/newsletter/unsubscribe?token=${encodeURIComponent(sub.token)}`;
    const content = weeklyBriefingEmail({
      articles,
      rangeLabel,
      unsubscribeUrl,
    });
    const { sent } = await sendTransactionalEmail({
      to: sub.email,
      subject,
      ...content,
    });
    if (sent) successCount += 1;
    else failureCount += 1;
  }

  const finalStatus = successCount > 0 ? "sent" : subscribers.length === 0 ? "skipped" : "failed";
  let beehiivPostId: string | undefined;

  if (finalStatus === "sent") {
    const beehiiv = await createBeehiivWeeklyPost({
      title: subject,
      subtitle: rangeLabel,
      intro,
      articles,
    });
    if (beehiiv.ok) beehiivPostId = beehiiv.postId;
  }

  await supabase
    .from("newsletter_editions")
    .update({
      status: finalStatus,
      recipient_count: subscribers.length,
      success_count: successCount,
      failure_count: failureCount,
      sent_at: finalStatus === "sent" ? new Date().toISOString() : null,
      error_message:
        finalStatus === "failed"
          ? "All sends failed"
          : finalStatus === "skipped"
            ? "No confirmed subscribers"
            : beehiivPostId
              ? `beehiiv:${beehiivPostId}`
              : null,
    })
    .eq("week_key", week.weekKey);

  return {
    ok: finalStatus === "sent" || finalStatus === "skipped",
    skipped: finalStatus === "skipped" ? "no_subscribers" : undefined,
    weekKey: week.weekKey,
    articleCount: articles.length,
    recipientCount: subscribers.length,
    successCount,
    failureCount,
    beehiivPostId,
  };
}

export async function setAutoSendEnabled(enabled: boolean): Promise<void> {
  const supabase = createServiceClient();
  await supabase.from("newsletter_settings").upsert({
    id: 1,
    auto_send_enabled: enabled,
    updated_at: new Date().toISOString(),
  });
}

export async function isAutoSendEnabled(): Promise<boolean> {
  if (!isServiceRoleConfigured()) return true;
  const supabase = createServiceClient();
  const { data } = await supabase
    .from("newsletter_settings")
    .select("auto_send_enabled")
    .eq("id", 1)
    .maybeSingle();
  return data?.auto_send_enabled !== false;
}
