import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { ResearchDatabase } from "./database.types";

export async function createResearchClient() {
  const cookieStore = await cookies();

  const url = process.env.NEXT_PUBLIC_RESEARCH_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_RESEARCH_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    throw new Error("Research Desk Supabase environment variables are not configured for this deployment.");
  }

  return createServerClient<ResearchDatabase>(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Server Component
        }
      },
    },
  });
}
