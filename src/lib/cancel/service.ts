import { createServiceClient, isServiceRoleConfigured } from "@/lib/supabase/service";
import { sendTransactionalEmail } from "@/lib/email/send";
import { subscriptionEndedEmail } from "@/lib/email/templates";
import {
  NEWSLETTER_CANCEL_REASONS,
  PREMIUM_CANCEL_REASONS,
  newsletterCopy,
  premiumCopy,
  type CancelCopy,
  type CancelKind,
} from "./types";

export type CancelLookup =
  | { status: "invalid" }
  | { status: "already"; copy: CancelCopy }
  | { status: "active"; copy: CancelCopy; kind: CancelKind; token: string };

function formatDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  try {
    return new Date(iso).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "Africa/Nairobi",
    });
  } catch {
    return null;
  }
}

export async function lookupCancelToken(
  kind: string | undefined,
  token: string | undefined
): Promise<CancelLookup> {
  if (!token || token.length < 10 || token.length > 80) return { status: "invalid" };
  if (kind !== "newsletter" && kind !== "premium") return { status: "invalid" };
  if (!isServiceRoleConfigured()) return { status: "invalid" };

  const trimmed = token.trim();
  const service = createServiceClient();

  if (kind === "newsletter") {
    const { data: row } = await service
      .from("newsletter_subscribers")
      .select("id, unsubscribed_at, status")
      .or(`unsubscribe_token.eq.${trimmed},confirm_token.eq.${trimmed}`)
      .maybeSingle();

    if (!row) return { status: "invalid" };
    const copy = newsletterCopy();
    if (row.unsubscribed_at || row.status === "unsubscribed") {
      return { status: "already", copy };
    }
    return { status: "active", copy, kind: "newsletter", token: trimmed };
  }

  const { data: sub } = await service
    .from("subscriptions")
    .select("id, status, cancel_at_period_end, current_period_end, cancel_token")
    .eq("cancel_token", trimmed)
    .maybeSingle();

  if (!sub) return { status: "invalid" };

  const endLabel = formatDate(sub.current_period_end);
  const copy = premiumCopy(endLabel);

  if (sub.cancel_at_period_end || sub.status === "cancelled" || sub.status === "expired") {
    return { status: "already", copy };
  }

  return { status: "active", copy, kind: "premium", token: trimmed };
}

export async function processCancel(params: {
  kind: CancelKind;
  token: string;
  reason: string | null;
}): Promise<{ ok: boolean; already?: boolean; accessEndLabel?: string | null }> {
  if (!isServiceRoleConfigured()) return { ok: false };

  const trimmed = params.token.trim();
  const service = createServiceClient();

  if (params.kind === "newsletter") {
    const allowed = (NEWSLETTER_CANCEL_REASONS as readonly string[]).includes(params.reason ?? "")
      ? params.reason
      : null;

    const { data: row } = await service
      .from("newsletter_subscribers")
      .select("id, unsubscribed_at")
      .or(`unsubscribe_token.eq.${trimmed},confirm_token.eq.${trimmed}`)
      .maybeSingle();

    if (!row) return { ok: false };
    if (row.unsubscribed_at) return { ok: true, already: true };

    const payload: Record<string, unknown> = {
      unsubscribed_at: new Date().toISOString(),
      status: "unsubscribed",
    };
    if (allowed) payload.unsubscribe_reason = allowed;

    const { error } = await service.from("newsletter_subscribers").update(payload).eq("id", row.id);
    if (error) {
      const retry = await service
        .from("newsletter_subscribers")
        .update({ unsubscribed_at: new Date().toISOString() })
        .eq("id", row.id);
      if (retry.error) return { ok: false };
    }
    return { ok: true };
  }

  // Premium
  const allowed = (PREMIUM_CANCEL_REASONS as readonly string[]).includes(params.reason ?? "")
    ? params.reason
    : null;

  const { data: sub } = await service
    .from("subscriptions")
    .select("id, user_id, status, cancel_at_period_end, current_period_end, plan:subscription_plans(name)")
    .eq("cancel_token", trimmed)
    .maybeSingle();

  if (!sub) return { ok: false };

  const endLabel = formatDate(sub.current_period_end);

  if (sub.cancel_at_period_end || sub.status === "cancelled" || sub.status === "expired") {
    return { ok: true, already: true, accessEndLabel: endLabel };
  }

  const update: Record<string, unknown> = { cancel_at_period_end: true };
  if (allowed) update.cancel_reason = allowed;

  const { error } = await service.from("subscriptions").update(update).eq("id", sub.id);
  if (error) {
    console.error("[cancel] premium update", error.message);
    return { ok: false };
  }

  await service.from("subscription_history").insert({
    subscription_id: sub.id,
    user_id: sub.user_id,
    event: "cancelled",
    previous_status: sub.status,
    new_status: sub.status,
    note: allowed
      ? `Renewal cancelled via email link. Reason: ${allowed}`
      : "Renewal cancelled via email link — access continues until period end.",
    actor: "cancel_link",
  });

  // Confirmation email (once)
  try {
    const { data: userData } = await service.auth.admin.getUserById(sub.user_id);
    const email = userData.user?.email;
    const planName =
      (Array.isArray(sub.plan) ? sub.plan[0]?.name : (sub.plan as { name?: string } | null)?.name) ??
      "MMWA Premium";
    if (email) {
      const mail = subscriptionEndedEmail({ planName, reason: "cancelled" });
      await sendTransactionalEmail({ to: email, ...mail });
    }
  } catch (err) {
    console.warn("[cancel] premium confirmation email failed", err);
  }

  return { ok: true, accessEndLabel: endLabel };
}

/** Ensure every active subscription has a cancel_token (for account + email links). */
export async function ensureSubscriptionCancelToken(subscriptionId: string): Promise<string | null> {
  if (!isServiceRoleConfigured()) return null;
  const service = createServiceClient();
  const { data } = await service
    .from("subscriptions")
    .select("cancel_token")
    .eq("id", subscriptionId)
    .maybeSingle();
  if (data?.cancel_token) return data.cancel_token as string;

  const token = crypto.randomUUID();
  const { error } = await service
    .from("subscriptions")
    .update({ cancel_token: token })
    .eq("id", subscriptionId);
  if (error) {
    console.warn("[cancel] could not set cancel_token", error.message);
    return null;
  }
  return token;
}
