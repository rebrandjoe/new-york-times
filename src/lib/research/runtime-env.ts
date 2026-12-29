export const RESEARCH_PROJECT_REF = "gvnzclkohtdsmvnxlndk";
export const LIVE_PROJECT_REF = "uhkmgirkogzmnkkidcgm";

export type PublicConfigCode = "url-absent" | "url-invalid" | "url-live-project" | "publishable-absent";

export type PublicConfig =
  | { ok: true; url: string; key: string; projectRef: string }
  | { ok: false; code: PublicConfigCode; host?: string };

const PUBLIC_MESSAGES: Record<PublicConfigCode, string> = {
  "url-absent":
    "NEXT_PUBLIC_RESEARCH_SUPABASE_URL is not available to this server process.",
  "url-invalid": "NEXT_PUBLIC_RESEARCH_SUPABASE_URL is present but is not a usable Supabase URL.",
  "url-live-project":
    "The Research Desk URL points at the live website project, not the development project.",
  "publishable-absent":
    "NEXT_PUBLIC_RESEARCH_SUPABASE_PUBLISHABLE_KEY is not available to this server process.",
};

export function publicConfigMessage(code: PublicConfigCode, deployment?: string) {
  const where = deployment === "production" ? " This is the production deployment." : "";
  return `${PUBLIC_MESSAGES[code]}${where}`;
}

function read(env: Record<string, string | undefined>, name: string) {
  const value = env[name];
  const trimmed = typeof value === "string" ? value.trim() : "";
  return trimmed || undefined;
}

/**
 * Reads the whole environment object. Callers must pass `process.env`, not
 * `process.env.NEXT_PUBLIC_*`, so Next.js does not inline an empty build-time value.
 */
export function readResearchPublicConfig(env: Record<string, string | undefined>): PublicConfig {
  const url = read(env, "RESEARCH_SUPABASE_URL") ?? read(env, "NEXT_PUBLIC_RESEARCH_SUPABASE_URL");
  const key =
    read(env, "RESEARCH_SUPABASE_PUBLISHABLE_KEY") ?? read(env, "NEXT_PUBLIC_RESEARCH_SUPABASE_PUBLISHABLE_KEY");
  if (!url) return { ok: false, code: "url-absent" };

  let host = "";
  try {
    host = new URL(url).hostname;
  } catch {
    return { ok: false, code: "url-invalid" };
  }
  const projectRef = host.split(".")[0] ?? "";
  if (!projectRef) return { ok: false, code: "url-invalid", host };
  if (projectRef === LIVE_PROJECT_REF) return { ok: false, code: "url-live-project", host };
  if (projectRef !== RESEARCH_PROJECT_REF) return { ok: false, code: "url-invalid", host };
  if (!key) return { ok: false, code: "publishable-absent" };
  return { ok: true, url, key, projectRef };
}

export class ResearchConfigError extends Error {
  readonly code: PublicConfigCode;

  constructor(code: PublicConfigCode, deployment?: string) {
    super(publicConfigMessage(code, deployment));
    this.name = "ResearchConfigError";
    this.code = code;
  }
}
