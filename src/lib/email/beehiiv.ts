/**
 * Beehiiv v2 API.
 * Failures are logged and returned; callers should not fail the local signup or send on Beehiiv errors.
 *
 * Confirmation + welcome emails are sent by Resend (site flow).
 * Beehiiv must not send a second confirm/welcome when we dual-write the list.
 * Weekly briefings are also recorded as published Beehiiv posts, without a second email send.
 *
 * Env:
 *   BEEHIIV_API_KEY          — Bearer token from Beehiiv settings
 *   BEEHIIV_PUBLICATION_ID   — e.g. pub_xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
 */

export type BeehiivSubscribeResult =
  | { ok: true; subscriptionId?: string }
  | { ok: false; reason: string; status?: number };

export type BeehiivPostArticle = {
  title: string;
  excerpt: string;
  href: string;
  imageUrl: string | null;
};

export type BeehiivPostResult =
  | { ok: true; postId?: string }
  | { ok: false; reason: string; status?: number };

function beehiivConfig() {
  const apiKey = process.env.BEEHIIV_API_KEY?.trim();
  const publicationId = process.env.BEEHIIV_PUBLICATION_ID?.trim();
  return { apiKey, publicationId };
}

export async function subscribeEmailToBeehiiv(email: string): Promise<BeehiivSubscribeResult> {
  const { apiKey, publicationId } = beehiivConfig();

  if (!apiKey || !publicationId) {
    console.warn("[beehiiv] BEEHIIV_API_KEY or BEEHIIV_PUBLICATION_ID is not set — skipping sync");
    return { ok: false, reason: "not_configured" };
  }

  const url = `https://api.beehiiv.com/v2/publications/${encodeURIComponent(publicationId)}/subscriptions`;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        email,
        // Resend sends confirm + welcome; do not let Beehiiv send either.
        send_welcome_email: false,
        // Publication-level double opt-in would still send a Beehiiv confirm email.
        // Override off so the subscriber is stored without Beehiiv's confirm mail.
        double_opt_override: "off",
        // Allow someone who unsubscribed in Beehiiv to opt in again via the site.
        reactivate_existing: true,
        utm_source: "josephmmwa.com",
        utm_medium: "website",
        utm_campaign: "newsletter_signup",
        referring_site: process.env.NEXT_PUBLIC_SITE_URL || "https://josephmmwa.com",
      }),
    });

    if (response.ok || response.status === 201) {
      let subscriptionId: string | undefined;
      try {
        const json = (await response.json()) as { data?: { id?: string } };
        subscriptionId = json?.data?.id;
      } catch {
        // body optional
      }
      return { ok: true, subscriptionId };
    }

    // 409 / already subscribed is still a successful outcome for our purposes.
    if (response.status === 400 || response.status === 409) {
      const text = await response.text().catch(() => "");
      console.info("[beehiiv] subscription already exists or soft-rejected", response.status, text.slice(0, 200));
      return { ok: true };
    }

    const errText = await response.text().catch(() => "");
    console.error("[beehiiv] subscribe failed", response.status, errText.slice(0, 300));
    return { ok: false, reason: "api_error", status: response.status };
  } catch (err) {
    console.error("[beehiiv] network error", err);
    return { ok: false, reason: "network_error" };
  }
}

function weeklyBlocks(intro: string, articles: BeehiivPostArticle[]) {
  const blocks: Record<string, unknown>[] = [
    { type: "paragraph", plaintext: intro },
  ];

  for (const article of articles) {
    if (article.imageUrl) {
      blocks.push({
        type: "image",
        imageUrl: article.imageUrl,
        url: article.href,
        alt_text: article.title,
      });
    }
    blocks.push({ type: "heading", level: "2", text: article.title });
    if (article.excerpt) {
      blocks.push({ type: "paragraph", plaintext: article.excerpt });
    }
    blocks.push({
      type: "button",
      text: "Read Full Story",
      href: article.href,
      target: "_blank",
    });
  }

  blocks.push({
    type: "paragraph",
    plaintext: "Thank you for reading and for being part of our growing readership.\nThe Mmwa Health Network",
  });

  return blocks;
}

/** Records the weekly briefing as a published Beehiiv post without sending a second email. */
export async function createBeehiivWeeklyPost(params: {
  title: string;
  subtitle: string;
  intro: string;
  articles: BeehiivPostArticle[];
}): Promise<BeehiivPostResult> {
  const { apiKey, publicationId } = beehiivConfig();
  if (!apiKey || !publicationId) {
    console.warn("[beehiiv] not configured — weekly post not recorded");
    return { ok: false, reason: "not_configured" };
  }

  if (params.articles.length === 0) {
    return { ok: false, reason: "no_articles" };
  }

  const url = `https://api.beehiiv.com/v2/publications/${encodeURIComponent(publicationId)}/posts`;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        title: params.title,
        subtitle: params.subtitle,
        status: "confirmed",
        blocks: weeklyBlocks(params.intro, params.articles),
        thumbnail_image_url: params.articles.find((article) => article.imageUrl)?.imageUrl ?? undefined,
        // Web only. Resend already emails subscribers; do not send a duplicate from Beehiiv.
        recipients: {
          web: { tier_ids: ["free"] },
        },
        utm_source: "beehiiv",
        utm_medium: "newsletter",
        utm_campaign: "mmwa_briefing",
      }),
    });

    if (response.ok || response.status === 201) {
      let postId: string | undefined;
      try {
        const json = (await response.json()) as { data?: { id?: string } };
        postId = json?.data?.id;
      } catch {
        // body optional
      }
      console.info("[beehiiv] weekly post recorded", postId ?? "no-id");
      return { ok: true, postId };
    }

    const errText = await response.text().catch(() => "");
    console.error("[beehiiv] weekly post failed", response.status, errText.slice(0, 400));
    return { ok: false, reason: "api_error", status: response.status };
  } catch (err) {
    console.error("[beehiiv] weekly post network error", err);
    return { ok: false, reason: "network_error" };
  }
}
