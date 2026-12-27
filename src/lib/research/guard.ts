import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { researchDestination, researchSignInPath } from "./destination";
import { createResearchClient } from "./supabase-server";

/** Research Desk boundary. Unauthenticated visitors never go to the public `/sign-in`. */
export async function requireResearchUser() {
  const supabase = await createResearchClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const headerStore = await headers();
    const destination = researchDestination(headerStore.get("x-research-pathname"));
    redirect(researchSignInPath(destination));
  }

  return { supabase, user };
}
