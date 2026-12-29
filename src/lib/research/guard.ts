import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { researchAccess } from "./access-decision";
import { researchDestination, researchSignInPath } from "./destination";
import { createResearchClient } from "./supabase-server";

export { researchAccess };

/**
 * Page boundary. Unauthenticated visitors go to Research Desk sign-in.
 * An authenticated non-administrator is signed out and denied.
 */
export async function requireResearchUser() {
  const supabase = await createResearchClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const access = researchAccess(user);
  if (access === "anonymous") {
    const headerStore = await headers();
    const destination = researchDestination(headerStore.get("x-research-pathname"));
    redirect(researchSignInPath(destination));
  }
  if (access === "forbidden" || !user) {
    await supabase.auth.signOut();
    redirect("/research/sign-in?error=unauthorized");
  }

  return { supabase, user };
}

/**
 * API boundary. 401 when there is no session, 403 when the session is not
 * the authorized administrator. No research or AI work should run before this.
 */
export async function authorizeResearchApi() {
  const supabase = await createResearchClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const access = researchAccess(user);
  if (access === "anonymous") {
    return {
      ok: false as const,
      response: Response.json(
        { ok: false, message: "Sign in required." },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      ),
    };
  }
  if (access === "forbidden" || !user) {
    await supabase.auth.signOut();
    return {
      ok: false as const,
      response: Response.json(
        { ok: false, message: "Not authorized for the Research Desk." },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      ),
    };
  }

  return { ok: true as const, supabase, user };
}