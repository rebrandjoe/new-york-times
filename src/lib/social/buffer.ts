/**
 * Buffer → X when an article is published.
 *
 * Uses Buffer's current GraphQL API (https://api.buffer.com).
 * The legacy REST API (api.bufferapp.com/1) does not accept modern channel IDs
 * and is being retired.
 *
 * Env (Vercel Production):
 *   BUFFER_ACCESS_TOKEN   — Buffer API key (Bearer). Create at
 *                           https://publish.buffer.com/settings/api
 *                           (or a GraphQL OAuth token with posts:write).
 *   BUFFER_X_PROFILE_ID   — GraphQL channel id for X/Twitter
 *                           (e.g. 6b1ef4c1ce80d47a49a2204c for @Joseph_Mmwa)
 *   BUFFER_MODE           — "now" | "queue" (default queue)
 *                           now   → mode: shareNow
 *                           queue → mode: addToQueue
 */

const BUFFER_GRAPHQL = "https://api.buffer.com";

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

const CREATE_POST_MUTATION = `
mutation CreatePost($input: CreatePostInput!) {
  createPost(input: $input) {
    ... on PostActionSuccess {
      post {
        id
        text
        status
      }
    }
    ... on MutationError {
      message
    }
  }
}
`;

/**
 * Share or queue an update on the configured X channel via Buffer GraphQL.
 */
export async function shareArticleToBufferX(params: {
  title: string;
  slug: string;
  excerpt?: string | null;
}): Promise<BufferShareResult> {
  const token = process.env.BUFFER_ACCESS_TOKEN?.trim();
  const channelId = process.env.BUFFER_X_PROFILE_ID?.trim();
  const modeRaw = (process.env.BUFFER_MODE || "queue").toLowerCase().trim();
  const mode: "queue" | "now" = modeRaw === "now" ? "now" : "queue";

  if (!token || !channelId) {
    console.warn(
      "[buffer] BUFFER_ACCESS_TOKEN or BUFFER_X_PROFILE_ID not set — skipping social share"
    );
    return { ok: false, reason: "not_configured" };
  }

  const text = buildArticleTweetText({
    title: params.title,
    slug: params.slug,
  });

  const input = {
    text,
    channelId,
    schedulingType: "automatic",
    mode: mode === "now" ? "shareNow" : "addToQueue",
  };

  try {
    const res = await fetch(BUFFER_GRAPHQL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        query: CREATE_POST_MUTATION,
        variables: { input },
      }),
    });

    const rawText = await res.text();
    let json: {
      data?: {
        createPost?: {
          post?: { id?: string; text?: string; status?: string };
          message?: string;
        };
      };
      errors?: { message?: string }[];
    } = {};

    try {
      json = JSON.parse(rawText) as typeof json;
    } catch {
      console.error("[buffer] non-JSON response", res.status, rawText.slice(0, 400));
      return { ok: false, reason: `http_${res.status}_non_json` };
    }

    if (!res.ok) {
      const reason =
        json.errors?.[0]?.message ||
        json.data?.createPost?.message ||
        `http_${res.status}`;
      console.error("[buffer] share failed:", reason, rawText.slice(0, 500));
      return { ok: false, reason };
    }

    if (json.errors?.length) {
      const reason = json.errors.map((e) => e.message).filter(Boolean).join("; ") || "graphql_error";
      console.error("[buffer] GraphQL errors:", reason);
      return { ok: false, reason };
    }

    const payload = json.data?.createPost;
    if (!payload) {
      console.error("[buffer] empty createPost payload", rawText.slice(0, 500));
      return { ok: false, reason: "empty_response" };
    }

    if (payload.message && !payload.post) {
      console.error("[buffer] MutationError:", payload.message);
      return { ok: false, reason: payload.message };
    }

    const updateId = payload.post?.id;
    if (!updateId) {
      console.error("[buffer] no post id in response", rawText.slice(0, 500));
      return { ok: false, reason: "missing_post_id" };
    }

    console.info("[buffer] shared to X", {
      slug: params.slug,
      mode,
      updateId,
      channelId,
      status: payload.post?.status,
    });
    return { ok: true, updateId, mode };
  } catch (err) {
    console.error("[buffer] share error:", err);
    return { ok: false, reason: "network_error" };
  }
}

export function bufferIsConfigured(): boolean {
  return isConfigured();
}
