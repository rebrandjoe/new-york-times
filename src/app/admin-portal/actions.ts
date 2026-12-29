"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/cms/admin-guard";
import { establishResearchSession } from "@/lib/portal/exchange";
import { createResearchClient } from "@/lib/research/supabase-server";
import { createClient } from "@/lib/supabase/server";

const RESEARCH_DESK_ORIGIN =
  "https://new-york-times-git-feat-mmwa-research-desk-new-york-times1.vercel.app";

export async function connectResearchDeskAction() {
  const { user } = await requireAdmin("/admin-portal");
  const result = await establishResearchSession(user);
  if (!result.ok) {
    redirect(`/admin-portal?error=${encodeURIComponent(result.message)}`);
  }

  const callback = new URL("/research/auth/callback", RESEARCH_DESK_ORIGIN);
  callback.searchParams.set("token_hash", result.tokenHash);
  callback.searchParams.set("type", "email");
  callback.searchParams.set("next", "/research");
  redirect(callback.toString());
}

export async function portalSignOutAction() {
  const website = await createClient();
  const research = await createResearchClient().catch(() => null);
  await Promise.all([
    website.auth.signOut(),
    research ? research.auth.signOut() : Promise.resolve(),
  ]);
  redirect("/sign-in?redirectTo=/admin-portal");
}
