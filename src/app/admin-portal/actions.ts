"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/cms/admin-guard";
import { establishResearchSession } from "@/lib/portal/exchange";
import { createResearchClient } from "@/lib/research/supabase-server";
import { createClient } from "@/lib/supabase/server";

export async function connectResearchDeskAction() {
  const { user } = await requireAdmin("/admin-portal");
  const result = await establishResearchSession(user);
  if (!result.ok) {
    redirect(`/admin-portal?error=${encodeURIComponent(result.message)}`);
  }
  redirect("/admin-portal");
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
