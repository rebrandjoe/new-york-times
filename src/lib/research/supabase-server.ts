import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { isResearchAuthCookie } from "./cookies";
import type { ResearchDatabase } from "./database.types";
import { readResearchPublicConfig, ResearchConfigError } from "./runtime-env";

export async function createResearchClient(options?: { persistCookies?: boolean }) {
  const cookieStore = await cookies();
  const config = readResearchPublicConfig(process.env);
  if (!config.ok) {
    throw new ResearchConfigError(config.code, process.env.VERCEL_ENV);
  }
  const { url, key, projectRef } = config;

  return createServerClient<ResearchDatabase>(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll().filter((cookie) => isResearchAuthCookie(cookie.name, projectRef));
      },
      setAll(cookiesToSet) {
        const write = () => {
          cookiesToSet.forEach(({ name, value, options: cookieOptions }) => {
            if (!isResearchAuthCookie(name, projectRef)) return;
            cookieStore.set(name, value, cookieOptions);
          });
        };
        if (options?.persistCookies) {
          write();
          return;
        }
        try {
          write();
        } catch (error) {
          const message = error instanceof Error ? error.message : "";
          if (!/Cookies can only be modified|Server Component/i.test(message)) throw error;
        }
      },
    },
  });
}