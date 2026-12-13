/**
 * Buffer → X (Twitter) when an article is published.
 *
 * Env (server-only, set in Vercel):
 *   BUFFER_ACCESS_TOKEN   — Buffer API access token
 *   BUFFER_X_PROFILE_ID   — Buffer profile/channel ID for your X account
 *   BUFFER_MODE           — "queue" (default) | "now"
 *                           queue  → add to Buffer queue (scheduled slots)
 *                           now    → share immediately
 *
 * Connect X inside Buffer first (Channels). Profile ID is in the channel URL
 * or from Buffer API: GET /1/profiles.json?access_token=...
 *
 * Failures are logged only — publishing on the site must not depend on Buffer.
 */

const BUFFER_API = "https://api.bufferapp.com/1";

export type BufferShareResult =
  | { ok: true; updateId?: string; mode: "queue" | "now" }
  | { ok: false; reason: string };

function isConfigured(): boolean {
  return Boolean(
    process.env.BUFFER_ACCESS_TOKEN?.trim() && process.env.BUFFER_X_PROFILE_ID?.trim()
  );
}

/** Build a post under X's 280 character limit: headline + URL. */
export function buildArticleTweetText(params: {
  title: string;
  slug: string;
  siteUrl?: string;
}): string {
  const site = (params.siteUrl || process.env.NEXT_PUBLIC_SITE_URL || "https://josephmmwa.com").replace(
    /\/$/,
    ""
  );
  const url = `${site}/article/${params.slug}`;
  const maxBody = 280 - url.length - 1; // space before URL
  let title = params.title.trim();
  if (title.length > maxBody) {
    title = title.slice(0, Math.max(0, maxBody - 1)).trimEnd() + "…";
  }
  return `${title} ${url}`;
}

/**
 * Queue or share an update on the configured X profile via Buffer.
 */
export async function shareArticleToBufferX(params: {
  title: string;
  slug: string;
  excerpt?: string | null;
}): Promise<BufferShareResult> {
  const token = process.env.BUFFER_ACCESS_TOKEN?.trim();
  const profileId = process.env.BUFFER_X_PROFILE_ID?.trim();
  const modeRaw = (process.env.BUFFER_MODE || "queue").toLowerCase().trim();
  const mode: "queue" | "now" = modeRaw === "now" ? "now" : "queue";

  if (!token || !profileId) {
    console.warn(
      "[buffer] BUFFER_ACCESS_TOKEN or BUFFER_X_PROFILE_ID not set — skipping social share"
    );
    return { ok: false, reason: "not_configured" };
  }

  const text = buildArticleTweetText({
    title: params.title,
    slug: params.slug,
  });

  const body = new URLSearchParams();
  body.set("access_token", token);
  body.set("text", text);
  body.append("profile_ids[]", profileId);
  const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://josephmmwa.com").replace(/\/$/, "");
  body.set("media[link]", `${site}/article/${params.slug}`);

  if (mode === "now") {
    body.set("now", "true");
  }

  try {
    const res = await fetch(`${BUFFER_API}/updates/create.json`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: body.toString(),
    });

    const json = (await res.json().catch(() => ({}))) as {
      success?: boolean;
      message?: string;
      updates?: { id?: string }[];
      code?: number;
    };

    if (!res.ok || json.success === false) {
      const reason = json.message || `http_${res.status}`;
      console.error("[buffer] share failed:", reason);
      return { ok: false, reason };
    }

    const updateId = json.updates?.[0]?.id;
    console.info("[buffer] shared to X", { slug: params.slug, mode, updateId });
    return { ok: true, updateId, mode };
  } catch (err) {
    console.error("[buffer] share error:", err);
    return { ok: false, reason: "network_error" };
  }
}

export function bufferIsConfigured(): boolean {
  return isConfigured();
}
