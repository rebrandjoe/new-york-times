export const RESEARCH_PROJECT_REF = "gvnzclkohtdsmvnxlndk";

export type ServiceEnvCode =
  | "url-absent"
  | "url-mismatch"
  | "absent"
  | "malformed"
  | "wrong-role"
  | "wrong-project";

export type ServiceEnvStatus = { ok: true } | { ok: false; code: ServiceEnvCode };

const MESSAGES: Record<ServiceEnvCode, string> = {
  "url-absent": "The Research Desk URL is not available to this server process.",
  "url-mismatch": "The Research Desk URL does not point at the development project.",
  absent:
    "RESEARCH_SUPABASE_SERVICE_ROLE_KEY is absent from this server process. The website SUPABASE_SERVICE_ROLE_KEY is not used. If the variable is shared in Vercel, it must be linked to this project, assigned to Preview, and included in a new Preview deployment.",
  malformed: "RESEARCH_SUPABASE_SERVICE_ROLE_KEY is present but is not a usable key.",
  "wrong-role": "The Research Desk credential is present but is not a service-role key.",
  "wrong-project": "The service-role key belongs to a different Supabase project, not the Research Desk development project.",
};

export function researchServiceMessage(code: ServiceEnvCode) {
  return MESSAGES[code];
}

/** Names and non-secret claims only. The key itself is never returned. */
export function inspectResearchServiceEnv(env: Record<string, string | undefined>): ServiceEnvStatus {
  const url = env.NEXT_PUBLIC_RESEARCH_SUPABASE_URL?.trim();
  const key = env.RESEARCH_SUPABASE_SERVICE_ROLE_KEY?.trim();
  const publishable = env.NEXT_PUBLIC_RESEARCH_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url) return { ok: false, code: "url-absent" };

  let ref = "";
  try {
    ref = new URL(url).hostname.split(".")[0] ?? "";
  } catch {
    return { ok: false, code: "url-mismatch" };
  }
  if (ref !== RESEARCH_PROJECT_REF) return { ok: false, code: "url-mismatch" };
  if (!key) return { ok: false, code: "absent" };
  if ((publishable && key === publishable) || key.startsWith("sb_publishable_") || key.startsWith("sb_anon")) {
    return { ok: false, code: "wrong-role" };
  }

  if (key.startsWith("eyJ")) {
    const payload = jwtPayload(key);
    if (!payload) return { ok: false, code: "malformed" };
    if (payload.role !== "service_role") return { ok: false, code: "wrong-role" };
    if (payload.ref !== RESEARCH_PROJECT_REF) return { ok: false, code: "wrong-project" };
  } else if (key.length < 20) {
    return { ok: false, code: "malformed" };
  }

  return { ok: true };
}

export function serviceAuthFailureMessage(error: { message?: string; status?: number } | null) {
  const message = error?.message ?? "";
  if (error?.status === 401 || /invalid api key|unauthorized|jwt/i.test(message)) {
    return "Supabase rejected the Research Desk service credential. The key is present, but it was not accepted by the development project.";
  }
  if (/already registered|already been registered|already exists/i.test(message)) {
    return "The Research Desk administrator account already exists, but it could not be loaded.";
  }
  return "The Research Desk service request failed before a session could be created.";
}

function jwtPayload(token: string): { role?: string; ref?: string } | null {
  const segment = token.split(".")[1];
  if (!segment) return null;
  try {
    return JSON.parse(Buffer.from(segment, "base64url").toString("utf8")) as { role?: string; ref?: string };
  } catch {
    return null;
  }
}
