import { createClient } from "@supabase/supabase-js";
import { inspectResearchServiceEnv } from "@/lib/portal/service-env";
import type { ResearchDatabase } from "./database.types";

/** Server-only admin client for the Research Desk development project. */
export function createResearchAdminClient() {
  const status = inspectResearchServiceEnv(process.env);
  if (!status.ok) return null;
  return createClient<ResearchDatabase>(
    process.env.NEXT_PUBLIC_RESEARCH_SUPABASE_URL!.trim(),
    process.env.RESEARCH_SUPABASE_SERVICE_ROLE_KEY!.trim(),
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}
