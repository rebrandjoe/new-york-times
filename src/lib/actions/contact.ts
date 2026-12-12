"use server";

import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { sendTransactionalEmail } from "@/lib/email/send";
import type { ContactFormState } from "./form-state";

const CONTACT_TO = "contact@josephmmwa.com";
const SUBJECT_OPTIONS = new Set([
  "News tip or story submission",
  "Correction or clarification",
  "Research or media enquiry",
  "Partnerships and collaboration",
  "Advertising and sponsorship",
  "Other professional matter",
]);

const MAX_NAME = 120;
const MAX_EMAIL = 254;
const MAX_ORG = 200;
const MAX_MESSAGE = 8000;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX = 3;
const DUPLICATE_WINDOW_MS = 30 * 60 * 1000;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildContactEmail(params: {
  name: string;
  email: string;
  organisation: string;
  subject: string;
  message: string;
}): { subject: string; html: string; text: string } {
  const subjectLine = `[Contact] ${params.subject} — ${params.name}`;
  const text = [
    "New enquiry via josephmmwa.com/contact",
    "",
    `Name: ${params.name}`,
    `Email: ${params.email}`,
    params.organisation ? `Organisation: ${params.organisation}` : null,
    `Subject: ${params.subject}`,
    "",
    "Message:",
    params.message,
  ]
    .filter(Boolean)
    .join("\n");

  const html = `
    <div style="font-family:system-ui,-apple-system,sans-serif;font-size:15px;line-height:1.55;color:#111;">
      <p style="margin:0 0 16px;"><strong>New enquiry</strong> via josephmmwa.com/contact</p>
      <table style="border-collapse:collapse;width:100%;max-width:560px;">
        <tr><td style="padding:6px 0;color:#555;width:120px;">Name</td><td style="padding:6px 0;">${escapeHtml(params.name)}</td></tr>
        <tr><td style="padding:6px 0;color:#555;">Email</td><td style="padding:6px 0;"><a href="mailto:${escapeHtml(params.email)}">${escapeHtml(params.email)}</a></td></tr>
        ${
          params.organisation
            ? `<tr><td style="padding:6px 0;color:#555;">Organisation</td><td style="padding:6px 0;">${escapeHtml(params.organisation)}</td></tr>`
            : ""
        }
        <tr><td style="padding:6px 0;color:#555;">Subject</td><td style="padding:6px 0;">${escapeHtml(params.subject)}</td></tr>
      </table>
      <p style="margin:20px 0 8px;color:#555;">Message</p>
      <div style="white-space:pre-wrap;border-left:3px solid #f0a83a;padding:8px 12px;background:#fafafa;">${escapeHtml(params.message)}</div>
      <p style="margin:20px 0 0;font-size:12px;color:#888;">Reply to this email to respond directly to the sender.</p>
    </div>
  `.trim();

  return { subject: subjectLine, html, text };
}

export async function submitContactMessage(
  _prevState: ContactFormState,
  formData: FormData
): Promise<ContactFormState> {
  const honeypot = String(formData.get("website") ?? "").trim();
  if (honeypot) {
    return {
      status: "success",
      message: "Your message has been sent. Thank you for reaching out.",
    };
  }

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const organisation = String(formData.get("organisation") ?? "").trim();
  const subject = String(formData.get("subject") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();

  if (!name || !email || !subject || !message) {
    return { status: "error", message: "Please fill in all required fields." };
  }

  if (name.length > MAX_NAME || email.length > MAX_EMAIL || organisation.length > MAX_ORG) {
    return { status: "error", message: "One or more fields are too long. Please shorten your entry." };
  }

  if (message.length > MAX_MESSAGE) {
    return {
      status: "error",
      message: "Your message is too long. Please keep it under 8,000 characters.",
    };
  }

  if (!EMAIL_RE.test(email)) {
    return { status: "error", message: "Please enter a valid email address." };
  }

  if (!SUBJECT_OPTIONS.has(subject)) {
    return { status: "error", message: "Please select a valid subject." };
  }

  const supabase = await createClient();
  const now = Date.now();
  const rateSince = new Date(now - RATE_LIMIT_WINDOW_MS).toISOString();
  const dupSince = new Date(now - DUPLICATE_WINDOW_MS).toISOString();

  const { count: recentCount, error: rateError } = await supabase
    .from("contact_messages")
    .select("id", { count: "exact", head: true })
    .eq("email", email)
    .gte("created_at", rateSince);

  if (!rateError && (recentCount ?? 0) >= RATE_LIMIT_MAX) {
    return {
      status: "error",
      message: "You have sent several messages recently. Please wait a few minutes and try again.",
    };
  }

  const { data: recentMessages } = await supabase
    .from("contact_messages")
    .select("message")
    .eq("email", email)
    .gte("created_at", dupSince)
    .limit(10);

  if (recentMessages?.some((row) => row.message?.trim() === message)) {
    return {
      status: "error",
      message:
        "This message was already submitted. If you need to add detail, please revise your message.",
    };
  }

  const { error: insertError } = await supabase.from("contact_messages").insert({
    name,
    email,
    organisation: organisation || null,
    subject,
    message,
  });

  if (insertError) {
    console.error("[contact] insert failed", insertError.message);
    return {
      status: "error",
      message: "Something went wrong sending your message. Please try again.",
    };
  }

  try {
    const h = await headers();
    const ua = h.get("user-agent")?.slice(0, 120) ?? "";
    console.info(`[contact] enquiry from ${email} subject="${subject}" ua="${ua}"`);
  } catch {
    // ignore
  }

  const mail = buildContactEmail({ name, email, organisation, subject, message });

  const { sent } = await sendTransactionalEmail({
    to: CONTACT_TO,
    subject: mail.subject,
    html: mail.html,
    text: mail.text,
    replyTo: email,
  });

  if (!sent) {
    return {
      status: "error",
      message:
        "Your message was received but email delivery is temporarily unavailable. You can also write directly to contact@josephmmwa.com.",
    };
  }

  return {
    status: "success",
    message: "Your message has been sent. Thank you for reaching out.",
  };
}
