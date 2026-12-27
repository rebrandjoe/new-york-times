"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ResearchAuthState } from "./auth-state";
import { researchDestination } from "./destination";
import { createResearchClient } from "./supabase-server";

async function originFromHeaders(): Promise<string | null> {
  const headerStore = await headers();
  const host = headerStore.get("x-forwarded-host") ?? headerStore.get("host");
  if (!host) return null;
  const proto = headerStore.get("x-forwarded-proto") ?? "https";
  return `${proto}://${host}`;
}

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

  redirect(destination);
}

export async function researchSignUpAction(
  _prev: ResearchAuthState,
  formData: FormData
): Promise<ResearchAuthState> {
  const fullName = String(formData.get("fullName") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");
  const destination = researchDestination(String(formData.get("redirectTo") ?? ""));

  if (!fullName || !email || !password || !confirmPassword) {
    return { status: "error", message: "Please fill in every field." };
  }
  if (!email.includes("@")) {
    return { status: "error", message: "Enter a valid email address." };
  }
  if (password.length < 8) {
    return { status: "error", message: "Password must be at least 8 characters." };
  }
  if (password !== confirmPassword) {
    return { status: "error", message: "Passwords do not match." };
  }

  const origin = await originFromHeaders();
  const emailRedirectTo = origin
    ? `${origin}/research/sign-in?redirectTo=${encodeURIComponent(destination)}`
    : undefined;

  const supabase = await createResearchClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
      emailRedirectTo,
    },
  });

  if (error) {
    if (error.status === 429) {
      return { status: "error", message: "Too many attempts. Please wait a moment and try again." };
    }
    if (error.code === "user_already_exists" || error.message.includes("already registered")) {
      return { status: "error", message: "An account with this email already exists in the Research Desk." };
    }
    return { status: "error", message: error.message };
  }

  if (data.session) {
    redirect(destination);
  }

  return {
    status: "success",
    message:
      "Account created in the Research Desk project. If email confirmation is enabled there, confirm the message before signing in. No website account was created.",
  };
}

export async function researchSignOutAction() {
  const supabase = await createResearchClient();
  await supabase.auth.signOut();
  redirect("/research/sign-in");
}
