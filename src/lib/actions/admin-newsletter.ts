"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/cms/admin-guard";
import {
  getWeeklyPreview,
  sendWeeklyBriefing,
  setAutoSendEnabled,
} from "@/lib/newsletter/weekly-send";
import { ADMIN_EMAIL } from "@/lib/constants";

export async function adminNewsletterPreview() {
  await requireAdmin();
  return getWeeklyPreview();
}

export async function adminSendTestNewsletter(): Promise<{ ok: boolean; message: string }> {
  const { user } = await requireAdmin();
  const to = user.email || ADMIN_EMAIL;
  const result = await sendWeeklyBriefing({ triggeredBy: "test", testTo: to });
  if (result.ok && result.successCount > 0) {
    return { ok: true, message: `Test email sent to ${to}.` };
  }
  if (result.articleCount === 0) {
    return { ok: false, message: "No articles in this week to preview." };
  }
  return { ok: false, message: result.error || "Test send failed. Check RESEND_API_KEY." };
}

export async function adminSendWeeklyNewsletter(force = false): Promise<{ ok: boolean; message: string }> {
  await requireAdmin();
  const result = await sendWeeklyBriefing({ triggeredBy: "admin", force });
  revalidatePath("/admin/newsletter");

  if (result.skipped === "no_articles") {
    return { ok: true, message: "No published articles this week — newsletter not sent." };
  }
  if (result.skipped === "already_sent") {
    return { ok: true, message: "This week’s edition was already sent." };
  }
  if (result.skipped === "in_progress") {
    return { ok: true, message: "A send is already in progress." };
  }
  if (result.ok) {
    return {
      ok: true,
      message: `Sent to ${result.successCount} of ${result.recipientCount} subscribers (${result.failureCount} failed).`,
    };
  }
  return { ok: false, message: result.error || "Send failed." };
}

export async function adminSetNewsletterAutoSend(enabled: boolean): Promise<{ ok: boolean }> {
  await requireAdmin();
  await setAutoSendEnabled(enabled);
  revalidatePath("/admin/newsletter");
  return { ok: true };
}
