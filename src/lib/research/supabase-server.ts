import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { isResearchAuthCookie, researchProjectRef } from "./cookies";
import type { ResearchDatabase } from "./database.types";

export async function createResearchClient() {
  const cookieStore = await cookies();

  const url = process.env.NEXT_PUBLIC_RESEARCH_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_RESEARCH_SUPABASE_PUBLISHABLE_KEY;
  const projectRef = researchProjectRef(url);

  if (!url || !key || !projectRef) {
    throw new Error(
      "Research Desk Supabase environment variables are not configured for this deployment."
    );
  }

  return createServerClient<ResearchDatabase>(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll().filter((cookie) => isResearchAuthCookie(cookie.name, projectRef));
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            if (!isResearchAuthCookie(name, projectRef)) return;
            cookieStore.set(name, value, options);
          });
        } catch (error) {
          // Next throws this when a Server Component refreshes a session.
          // A Server Action must be allowed to keep the error so the cookie is not discarded.
          const message = error instanceof Error ? error.message : "";
          if (!/Cookies can only be modified|Server Component/i.test(message)) throw error;
        }
      },
    },
  });
}