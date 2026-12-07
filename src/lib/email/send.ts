import { Resend } from "resend";

const resendApiKey = process.env.RESEND_API_KEY;
const fromAddress =
  process.env.TRANSACTIONAL_EMAIL_FROM || "The Mmwa Health Network <notifications@josephmmwa.com>";

export async function sendTransactionalEmail(params: {
  to: string;
  subject: string;
  html: string;
  text?: string;
}): Promise<{ ok: true } | { error: string }> {
  if (!resendApiKey) {
    console.warn("[email] RESEND_API_KEY not configured — skipping send.");
    return { error: "Email is not configured." };
  }

  try {
    const resend = new Resend(resendApiKey);
    const { error } = await resend.emails.send({
      from: fromAddress,
      to: params.to,
      subject: params.subject,
      html: params.html,
      text: params.text,
    });
    if (error) {
      console.error("[email] send failed:", error);
      return { error: error.message };
    }
    return { ok: true };
  } catch (err) {
    console.error("[email] send exception:", err);
    return { error: err instanceof Error ? err.message : "Send failed" };
  }
}
