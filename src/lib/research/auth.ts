"use server";

import { redirect } from "next/navigation";
import { researchPortalAuthorized } from "@/lib/portal/handoff";
import type { ResearchAuthState } from "./auth-state";
import { researchDestination } from "./destination";
import { createResearchClient } from "./supabase-server";

export async function researchSignInAction(
  _prev: ResearchAuthState,
  formData: FormData
): Promise<ResearchAuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const destination = researchDestination(String(formData.get("redirectTo") ?? ""));

  if (!email || !password) {
    return { status: "error", message: "Please enter your email and password." };
  }

  const supabase = await createResearchClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    if (error.code === "email_not_confirmed") {
      return {
        status: "error",
        message: "Confirm your email before signing in. Check the inbox for this Research Desk account.",
      };
    }
    if (error.status === 429) {
      return { status: "error", message: "Too many attempts. Please wait a moment and try again." };
    }
    return { status: "error", message: "Incorrect email or password." };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !researchPortalAuthorized(user)) {
    await supabase.auth.signOut();
    return { status: "error", message: "This account is not authorized for the Research Desk." };
  }

  redirect(destination);
}

/** Public Research Desk registration is closed. This action never creates an account. */
export async function researchSignUpAction(): Promise<ResearchAuthState> {
  return {
    status: "error",
    message: "Research Desk registration is closed. Only the authorized administrator can sign in.",
  };
}

export async function researchSignOutAction() {
  const supabase = await createResearchClient();
  await supabase.auth.signOut();
  redirect("/research/sign-in");
}