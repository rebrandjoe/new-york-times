import { createClient } from "@supabase/supabase-js";
import type { ResearchDatabase } from "./database.types";

/** Server-only admin client for the Research Desk project. Never import from a client component. */
export function createResearchAdminClient() {
  const url = process.env.NEXT_PUBLIC_RESEARCH_SUPABASE_URL;
  const key = process.env.RESEARCH_SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient<ResearchDatabase>(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
