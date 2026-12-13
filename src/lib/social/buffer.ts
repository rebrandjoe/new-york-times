/**
 * Buffer → X (Twitter) when an article is published.
 *
 * Env (server-only, set in Vercel — Production + Preview if you test there):
 *   BUFFER_ACCESS_TOKEN   — Buffer API access token
 *   BUFFER_X_PROFILE_ID   — Buffer profile id for X (from GET /1/profiles.json)
 *   BUFFER_MODE           — "queue" (default) | "now"
 *
 * Note: Buffer silently ignores invalid profile_ids. We treat empty `updates`
 * as failure so a wrong ID is not reported as success.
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
  const maxBody = 280 - url.length - 1;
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

  const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://josephmmwa.com").replace(/\/$/, "");
  const articleUrl = `${site}/article/${params.slug}`;

  const body = new URLSearchParams();
  body.set("access_token", token);
  body.set("text", text);
  body.append("profile_ids[]", profileId);
  body.set("media[link]", articleUrl);
  // Avoid Buffer rewriting the josephmmwa.com link in ways that confuse X.
  body.set("shorten", "false");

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

    const rawText = await res.text();
    let json: {
      success?: boolean;
      message?: string;
      updates?: { id?: string; profile_id?: string }[];
      code?: number;
      error?: string;
    } = {};
    try {
      json = JSON.parse(rawText) as typeof json;
    } catch {
      console.error("[buffer] non-JSON response", res.status, rawText.slice(0, 400));
      return { ok: false, reason: `http_${res.status}_non_json` };
    }

    if (!res.ok || json.success === false) {
      const reason = json.message || json.error || `http_${res.status}`;
      console.error("[buffer] share failed:", reason, JSON.stringify(json).slice(0, 500));
      return { ok: false, reason };
    }

    // Buffer silently drops invalid profile_ids — success with empty updates means nothing posted.
    const updates = json.updates ?? [];
    if (updates.length === 0) {
      console.error(
        "[buffer] share returned success but zero updates — check BUFFER_X_PROFILE_ID",
        { profileId, slug: params.slug }
      );
      return {
        ok: false,
        reason: "empty_updates_check_profile_id",
      };
    }

    const updateId = updates[0]?.id;
    console.info("[buffer] shared to X", { slug: params.slug, mode, updateId, profileId });
    return { ok: true, updateId, mode };
  } catch (err) {
    console.error("[buffer] share error:", err);
    return { ok: false, reason: "network_error" };
  }
}

/**
 * List Buffer profiles for the access token (diagnostic).
 * Call from a one-off admin check or local script with the same env vars.
 */
export async function listBufferProfiles(): Promise<
  | { ok: true; profiles: { id: string; service: string; formatted_username?: string }[] }
  | { ok: false; reason: string }
> {
  const token = process.env.BUFFER_ACCESS_TOKEN?.trim();
  if (!token) return { ok: false, reason: "not_configured" };

  try {
    const res = await fetch(
      `${BUFFER_API}/profiles.json?access_token=${encodeURIComponent(token)}`,
      { headers: { Accept: "application/json" } }
    );
    if (!res.ok) {
      return { ok: false, reason: `http_${res.status}` };
    }
    const json = (await res.json()) as {
      id?: string;
      service?: string;
      formatted_username?: string;
    }[];
    if (!Array.isArray(json)) {
      return { ok: false, reason: "unexpected_shape" };
    }
    return {
      ok: true,
      profiles: json.map((p) => ({
        id: String(p.id ?? ""),
        service: String(p.service ?? ""),
        formatted_username: p.formatted_username,
      })),
    };
  } catch (err) {
    console.error("[buffer] list profiles error", err);
    return { ok: false, reason: "network_error" };
  }
}

export function bufferIsConfigured(): boolean {
  return isConfigured();
}
