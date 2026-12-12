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

/** Remove any leftover row for this email so a fresh subscribe can insert. */
async function purgeSubscriberEmail(email: string): Promise<void> {
  if (!isServiceRoleConfigured()) return;
  try {
    const service = createServiceClient();
    await service.from("newsletter_subscribers").delete().eq("email", email);
  } catch (err) {
    console.warn("[newsletter] purge before resubscribe failed", err);
  }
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
  let { error } = await supabase.from("newsletter_subscribers").insert({
    email,
    confirm_token: confirmToken,
    unsubscribe_token: unsubscribeToken,
  });

  // Unique violation or missing unsubscribe_token column — recover and retry once.
  if (error) {
    if (error.code === "23505") {
      // Email still in the table (e.g. soft-unsub from before delete-on-unsub).
      // Only purge if the row is unsubscribed / inactive; active confirmed stays blocked.
      if (isServiceRoleConfigured()) {
        const service = createServiceClient();
        const { data: existing } = await service
          .from("newsletter_subscribers")
          .select("id, confirmed_at, unsubscribed_at, status")
          .eq("email", email)
          .maybeSingle();

        const inactive =
          !existing ||
          !!existing.unsubscribed_at ||
          existing.status === "unsubscribed" ||
          existing.confirmed_at == null;

        // Allow resubscribe if never confirmed or previously unsubscribed.
        // Block only if currently confirmed and active.
        const activeConfirmed =
          existing &&
          existing.confirmed_at &&
          !existing.unsubscribed_at &&
          existing.status !== "unsubscribed";

        if (activeConfirmed) {
          await subscribeEmailToBeehiiv(email);
          return { status: "error", message: "This email is already subscribed." };
        }

        if (inactive) {
          await purgeSubscriberEmail(email);
          const retry = await supabase.from("newsletter_subscribers").insert({
            email,
            confirm_token: confirmToken,
            unsubscribe_token: unsubscribeToken,
          });
          error = retry.error;
        }
      } else {
        return { status: "error", message: "This email is already subscribed." };
      }
    } else if (error.message?.includes("unsubscribe_token")) {
      const retry = await supabase.from("newsletter_subscribers").insert({
        email,
        confirm_token: confirmToken,
      });
      error = retry.error;
    }
  }

  if (error) {
    if (error.code === "23505") {
      return { status: "error", message: "This email is already subscribed." };
    }
    console.error("[newsletter] subscribe failed:", error.message);
    return { status: "error", message: "Something went wrong. Please try again." };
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
