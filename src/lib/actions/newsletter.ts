"use server";

import { randomUUID } from "node:crypto";
import { createPublicClient } from "@/lib/supabase/public";
import { sendTransactionalEmail } from "@/lib/email/send";
import { newsletterConfirmEmail, newsletterWelcomeEmail } from "@/lib/email/templates";
import { createServiceClient, isServiceRoleConfigured } from "@/lib/supabase/service";
import { subscribeEmailToBeehiiv } from "@/lib/email/beehiiv";
import type { NewsletterFormState } from "./form-state";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

  // Generated here rather than read back after insert: the anonymous
  // signup role can insert a row but can't select it back (subscriber
  // lists are admin-only), so we supply the token ourselves.
  const confirmToken = randomUUID();

  const supabase = createPublicClient();
  const { error } = await supabase
    .from("newsletter_subscribers")
    .insert({ email, confirm_token: confirmToken });

  if (error) {
    if (error.code === "23505") {
      // Already in Supabase — still push to Beehiiv so campaigns stay in sync.
      const beehiiv = await subscribeEmailToBeehiiv(email);
      if (beehiiv.ok) {
        console.info("[newsletter] Beehiiv sync ok (existing subscriber)", email);
      } else {
        console.warn(
          "[newsletter] Beehiiv sync failed (existing subscriber):",
          beehiiv.reason,
          "status" in beehiiv ? beehiiv.status : ""
        );
      }
      return { status: "error", message: "This email is already subscribed." };
    }
    console.error("[newsletter] subscribe failed:", error.message);
    return { status: "error", message: "Something went wrong. Please try again." };
  }

  // Dual-write to Beehiiv for campaign delivery. Do not fail the local signup
  // if Beehiiv is misconfigured or temporarily unavailable.
  const beehiiv = await subscribeEmailToBeehiiv(email);
  if (beehiiv.ok) {
    console.info("[newsletter] Beehiiv sync ok", email, beehiiv.subscriptionId ?? "");
  } else {
    console.warn(
      "[newsletter] Beehiiv sync skipped/failed:",
      beehiiv.reason,
      "status" in beehiiv ? beehiiv.status : ""
    );
  }

  const confirmUrl = `${getSiteUrl()}/newsletter/confirm?token=${confirmToken}`;
  const emailContent = newsletterConfirmEmail({ confirmUrl });
  await sendTransactionalEmail({
    to: email,
    ...emailContent,
  });

  return { status: "success", message: "You're subscribed. Check your email to confirm." };
}

/**
 * Confirm a subscription token (double opt-in) and send a one-time welcome email.
 * Safe to call from the confirm page: welcome is only sent when the RPC reports
 * a successful new confirmation.
 */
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

  // Look up the subscriber email so we can send the welcome via Resend.
  // Token possession is the auth factor; service role is only used if configured.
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
    const { sent } = await sendTransactionalEmail({
      to: email,
      subject: welcome.subject,
      html: welcome.html,
      text: welcome.text,
    });
    if (sent) {
      console.info("[newsletter] welcome email sent", email);
    } else {
      console.warn("[newsletter] welcome email not sent", email);
    }
  } else {
    console.warn("[newsletter] confirmed but no email for welcome (token lookup missed)");
  }

  return true;
}
