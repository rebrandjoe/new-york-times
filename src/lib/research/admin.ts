import { createClient } from "@supabase/supabase-js";
import { inspectResearchServiceEnv } from "@/lib/portal/service-env";
import type { ResearchDatabase } from "./database.types";
import { readResearchPublicConfig } from "./runtime-env";

/** Server-only admin client for the Research Desk development project. */
export function createResearchAdminClient() {
  const config = readResearchPublicConfig(process.env);
  const status = inspectResearchServiceEnv(process.env);
  if (!config.ok || !status.ok) return null;
  const key = process.env.RESEARCH_SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!key) return null;
  return createClient<ResearchDatabase>(config.url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}