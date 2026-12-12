"use server";

import { randomUUID } from "node:crypto";
import { createPublicClient } from "@/lib/supabase/public";
import { sendTransactionalEmail } from "@/lib/email/send";
import { newsletterConfirmEmail, newsletterWelcomeEmail } from "@/lib/email/templates";
import { createServiceClient, isServiceRoleConfigured } from "@/lib/supabase/service";
import { subscribeEmailToBeehiiv } from "@/lib/email/beehiiv";
import type { NewsletterFormState } from "./form-state";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const UNSUBSCRIBE_REASONS = [
  "I receive too many emails.",
  "The content is no longer relevant to my interests.",
  "I don't have enough time to read the newsletters.",
  "I receive similar updates from other sources.",
  "Other reason.",
] as const;

export type UnsubscribeReason = (typeof UNSUBSCRIBE_REASONS)[number];

function getSiteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL || "https://josephmmwa.com";
}

export async function subscribeToNewsletter(
  _prevState: NewsletterFormState,
  formData: FormData
): Promise<NewsletterFormState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();

  if (!email || !EMAIL_PATTERN.test(email)) {
    return { status: "error", message: "Please enter a valid email address." };
  }

  const confirmToken = randomUUID();
  const unsubscribeToken = randomUUID();

  const supabase = createPublicClient();
  const { error } = await supabase.from("newsletter_subscribers").insert({
    email,
    confirm_token: confirmToken,
    unsubscribe_token: unsubscribeToken,
  });

  if (error) {
    if (error.message?.includes("unsubscribe_token")) {
      const retry = await supabase.from("newsletter_subscribers").insert({
        email,
        confirm_token: confirmToken,
      });
      if (retry.error) {
        if (retry.error.code === "23505") {
          await subscribeEmailToBeehiiv(email);
          return { status: "error", message: "This email is already subscribed." };
        }
        console.error("[newsletter] subscribe failed:", retry.error.message);
        return { status: "error", message: "Something went wrong. Please try again." };
      }
    } else if (error.code === "23505") {
      await subscribeEmailToBeehiiv(email);
      return { status: "error", message: "This email is already subscribed." };
    } else {
      console.error("[newsletter] subscribe failed:", error.message);
      return { status: "error", message: "Something went wrong. Please try again." };
    }
  }

  const beehiiv = await subscribeEmailToBeehiiv(email);
  if (!beehiiv.ok) {
    console.warn("[newsletter] Beehiiv sync skipped/failed:", beehiiv.reason);
  }

  const confirmUrl = `${getSiteUrl()}/newsletter/confirm?token=${confirmToken}`;
  const emailContent = newsletterConfirmEmail({ confirmUrl });
  await sendTransactionalEmail({
    to: email,
    ...emailContent,
  });

  return { status: "success", message: "You're subscribed. Check your email to confirm." };
}

export async function confirmNewsletterSubscription(token: string | undefined): Promise<boolean> {
  if (!token || token.length < 10 || token.length > 80) return false;

  const supabase = createPublicClient();
  const { data, error } = await supabase.rpc("confirm_newsletter_subscription", {
    p_token: token,
  });

  const confirmed = !error && data === true;
  if (!confirmed) {
    if (error) console.warn("[newsletter] confirm failed:", error.message);
    return false;
  }

  let email: string | null = null;
  try {
    if (isServiceRoleConfigured()) {
      const service = createServiceClient();
      const { data: row } = await service
        .from("newsletter_subscribers")
        .select("email")
        .eq("confirm_token", token)
        .maybeSingle();
      email = row?.email ?? null;
    }
  } catch (err) {
    console.warn("[newsletter] could not load subscriber email for welcome:", err);
  }

  if (email) {
    const welcome = newsletterWelcomeEmail();
    await sendTransactionalEmail({
      to: email,
      subject: welcome.subject,
      html: welcome.html,
      text: welcome.text,
    });
  }

  return true;
}

export type UnsubscribeLookup =
  | { status: "invalid" }
  | { status: "active" }
  | { status: "already" };

/** Validate token without changing status. */
export async function lookupUnsubscribeToken(
  token: string | undefined
): Promise<UnsubscribeLookup> {
  if (!token || token.length < 10 || token.length > 80) {
    return { status: "invalid" };
  }
  if (!isServiceRoleConfigured()) {
    return { status: "invalid" };
  }

  const trimmed = token.trim();
  const service = createServiceClient();
  const { data: row } = await service
    .from("newsletter_subscribers")
    .select("id, unsubscribed_at, status")
    .or(`unsubscribe_token.eq.${trimmed},confirm_token.eq.${trimmed}`)
    .maybeSingle();

  if (!row) return { status: "invalid" };
  if (row.unsubscribed_at || row.status === "unsubscribed") {
    return { status: "already" };
  }
  return { status: "active" };
}

export async function unsubscribeNewsletterByToken(
  token: string | undefined,
  reason?: string | null
): Promise<{ ok: boolean; already?: boolean }> {
  if (!token || token.length < 10 || token.length > 80) {
    return { ok: false };
  }

  const trimmed = token.trim();
  const cleanReason =
    reason && (UNSUBSCRIBE_REASONS as readonly string[]).includes(reason) ? reason : null;

  // Service-role path (authoritative)
  if (isServiceRoleConfigured()) {
    try {
      const service = createServiceClient();
      const { data: row } = await service
        .from("newsletter_subscribers")
        .select("id, unsubscribed_at")
        .or(`unsubscribe_token.eq.${trimmed},confirm_token.eq.${trimmed}`)
        .maybeSingle();

      if (!row) return { ok: false };

      if (row.unsubscribed_at) {
        return { ok: true, already: true };
      }

      const payload: Record<string, unknown> = {
        unsubscribed_at: new Date().toISOString(),
        status: "unsubscribed",
      };
      if (cleanReason) payload.unsubscribe_reason = cleanReason;

      let { error: updErr } = await service
        .from("newsletter_subscribers")
        .update(payload)
        .eq("id", row.id);

      if (updErr) {
        // Retry without status / reason if columns missing
        const minimal: Record<string, unknown> = {
          unsubscribed_at: new Date().toISOString(),
        };
        if (cleanReason) minimal.unsubscribe_reason = cleanReason;
        const retry = await service
          .from("newsletter_subscribers")
          .update(minimal)
          .eq("id", row.id);
        if (retry.error) {
          console.error("[newsletter] unsubscribe update failed", retry.error.message);
          return { ok: false };
        }
      }

      return { ok: true };
    } catch (err) {
      console.error("[newsletter] unsubscribe", err);
      return { ok: false };
    }
  }

  // RPC fallback
  try {
    const publicClient = createPublicClient();
    const { data, error } = await publicClient.rpc("unsubscribe_newsletter", {
      p_token: trimmed,
    });
    if (!error && data === true) return { ok: true };
  } catch {
    // ignore
  }

  return { ok: false };
}

/** Server action for the unsubscribe form. */
export async function submitUnsubscribeForm(
  _prev: { status: "idle" | "success" | "already" | "error"; message?: string },
  formData: FormData
): Promise<{ status: "idle" | "success" | "already" | "error"; message?: string }> {
  const token = String(formData.get("token") ?? "").trim();
  const reasonRaw = String(formData.get("reason") ?? "").trim();
  const reason = reasonRaw || null;

  const result = await unsubscribeNewsletterByToken(token, reason);
  if (!result.ok) {
    return {
      status: "error",
      message: "This unsubscribe link is not valid. If you need help, contact contact@josephmmwa.com.",
    };
  }
  if (result.already) {
    return { status: "already" };
  }
  return { status: "success" };
}
