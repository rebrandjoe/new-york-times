import webpush from "web-push";
import { createServiceClient } from "@/lib/supabase/service";
import { normalizeMediaUrl } from "@/lib/media-url";

function isConfigured(): boolean {
  return !!(
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY &&
    process.env.VAPID_PRIVATE_KEY &&
    process.env.NEXT_PUBLIC_SITE_URL
  );
}

/** Truncate at a word boundary for readable notification bodies. */
function truncateBody(text: string, maxLen = 140): string {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (cleaned.length <= maxLen) return cleaned;
  const slice = cleaned.slice(0, maxLen);
  const lastSpace = slice.lastIndexOf(" ");
  const base = lastSpace > 40 ? slice.slice(0, lastSpace) : slice;
  return `${base.replace(/[.,;:]+$/, "")}\u2026`;
}

export type NewArticlePushInput = {
  title: string;
  slug: string;
  excerpt?: string | null;
  /** Absolute or site-proxied featured image URL, if any. */
  imageUrl?: string | null;
};

function absoluteImage(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const normalized = normalizeMediaUrl(url);
    const resolved = new URL(normalized, process.env.NEXT_PUBLIC_SITE_URL);
    return resolved.protocol === "https:" ? resolved.href : null;
  } catch {
    return null;
  }
}

/**
 * Pushes a new-article notification to every stored subscriber.
 * Title = article headline. Body = excerpt snippet. Image = featured image.
 */
export async function sendNewArticlePush(article: NewArticlePushInput) {
  if (!isConfigured()) {
    console.warn("[push] VAPID keys not configured \u2014 skipping push send.");
    return;
  }

  webpush.setVapidDetails(
    `mailto:${process.env.PUSH_CONTACT_EMAIL || "contact@josephmmwa.com"}`,
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!
  );

  const supabase = createServiceClient();
  const { data: subscriptions, error } = await supabase.from("push_subscriptions").select("*");
  if (error || !subscriptions?.length) return;

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL!.replace(/\/$/, "");
  const articlePath = `/article/${article.slug}`;
  const url = `${siteUrl}${articlePath}`;

  const headline = article.title.trim();
  const excerpt = truncateBody(article.excerpt?.trim() || "New story on The Mmwa Health Network.", 140);
  const image = absoluteImage(article.imageUrl);

  const payload = JSON.stringify({
    title: headline,
    body: excerpt,
    url,
    path: articlePath,
    image,
    icon: image,
    tag: `article-${article.slug}`,
  });

  const staleEndpoints: string[] = [];

  await Promise.all(
    subscriptions.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          payload
        );
      } catch (err: unknown) {
        const statusCode =
          err && typeof err === "object" && "statusCode" in err
            ? (err as { statusCode?: number }).statusCode
            : undefined;
        if (statusCode === 404 || statusCode === 410) {
          staleEndpoints.push(sub.endpoint);
        } else {
          console.error("[push] send failed for", sub.endpoint, err);
        }
      }
    })
  );

  if (staleEndpoints.length) {
    await supabase.from("push_subscriptions").delete().in("endpoint", staleEndpoints);
  }
}
