import {
  ctaButton,
  EMAIL,
  emailShell,
  escapeHtml,
  hSection,
  hTitle,
  pBody,
  pExcerpt,
  pFooter,
  textLink,
} from "./design";

export function newsletterConfirmEmail(params: { confirmUrl: string }) {
  const text = `Confirm your subscription

Thank you for joining The MMWA Briefing — from The Mmwa Health Network.

Stay ahead of the latest health news, research, policy developments and emerging health stories across Africa and around the world.

Please confirm your email to receive future briefings.

Confirm your subscription:
${params.confirmUrl}

The Mmwa Health Network

If you did not request this, you can ignore this email.`;

  const html = emailShell(
    `${hTitle("Confirm your subscription", 22)}
     ${pBody("Thank you for joining <strong>The MMWA Briefing</strong> — from The Mmwa Health Network.")}
     ${pBody("Stay ahead of the latest health news, research, policy developments and emerging health stories across Africa and around the world.", { muted: true })}
     ${pBody("Please confirm your email to receive future briefings.", { mb: 24 })}
     ${ctaButton("Confirm your subscription", params.confirmUrl)}
     <p style="font-family:${EMAIL.fontBody};font-size:12px;line-height:1.5;color:${EMAIL.footer};margin:0 0 20px;">Or copy this link into your browser:<br/>
       <a href="${params.confirmUrl}" style="color:${EMAIL.accent};word-break:break-all;">${params.confirmUrl}</a>
     </p>
     ${pBody("The Mmwa Health Network", { mb: 0 })}`
  );

  return {
    subject: "Confirm your subscription to The MMWA Briefing",
    html,
    text,
  };
}

export function newsletterWelcomeEmail() {
  const text = `Welcome to The MMWA Briefing!

Thank you for subscribing! We're delighted to have you as part of our growing readership.

Through The MMWA Briefing, you'll receive health news, the latest developments and in-depth insights shaping healthcare across Africa and around the world.

We're glad you're here, and we look forward to keeping you informed.

Warm regards,
The Mmwa Health Network`;

  const html = emailShell(
    `${hTitle("Welcome to The MMWA Briefing!", 22)}
     ${pBody("Thank you for subscribing! We're delighted to have you as part of our growing readership.")}
     ${pBody("Through The MMWA Briefing, you'll receive health news, the latest developments and in-depth insights shaping healthcare across Africa and around the world.", { muted: true })}
     ${pBody("We're glad you're here, and we look forward to keeping you informed.", { mb: 24 })}
     ${pBody("Warm regards,<br/>The Mmwa Health Network", { mb: 0 })}`
  );

  return {
    subject: "Welcome to The MMWA Briefing!",
    html,
    text,
  };
}

export function weeklyBriefingEmail(params: {
  articles: { title: string; excerpt: string; href: string; imageUrl: string | null }[];
  rangeLabel: string;
  unsubscribeUrl: string;
}) {
  const intro = `Here is The MMWA Briefing for ${params.rangeLabel}, featuring the main stories that shaped health and healthcare in Kenya, across Africa and around the world this week.`;

  const articleText = params.articles
    .map((a, i) => `${i + 1}. ${a.title}\n${a.excerpt}\nRead more: ${a.href}\n`)
    .join("\n");

  const text = `The MMWA Briefing – Weekly Edition\n${params.rangeLabel}\n\n${intro}\n\n${articleText}\n\nThank you for reading and for being part of our growing readership.\nThe Mmwa Health Network\n\nUnsubscribe: ${params.unsubscribeUrl}`;

  const articlesHtml = params.articles
    .map((a) => {
      const title = escapeHtml(a.title);
      const excerpt = escapeHtml(a.excerpt);
      const href = a.href;
      const img = a.imageUrl
        ? `<a href="${href}" style="display:block;text-decoration:none;">
            <img src="${escapeHtml(a.imageUrl)}" alt="" width="512" height="288" style="display:block;width:100%;max-width:512px;height:auto;border:0;margin:0 0 12px;" />
          </a>`
        : "";
      return `<div style="margin:0 0 28px;padding:0 0 24px;border-bottom:1px solid ${EMAIL.rule};">
        ${img}
        ${hSection(`<a href="${href}" style="color:${EMAIL.text};text-decoration:none;">${title}</a>`, 21)}
        ${pExcerpt(excerpt)}
        <p style="margin:0;">${textLink("Read Full Story →", href)}</p>
      </div>`;
    })
    .join("");

  const html = emailShell(
    `${hTitle("The MMWA Briefing", 28)}
     <p style="font-family:${EMAIL.fontBody};font-size:12px;font-weight:400;line-height:1.5;margin:0 0 20px;color:${EMAIL.footer};">${escapeHtml(params.rangeLabel)}</p>
     ${pBody(escapeHtml(intro), { mb: 28 })}
     ${articlesHtml}
     ${pBody("Thank you for reading and for being part of our growing readership.", { mb: 8 })}
     ${pBody("The Mmwa Health Network", { mb: 20 })}
     ${pFooter(`<a href="${params.unsubscribeUrl}" style="color:${EMAIL.footer};text-decoration:underline;">Unsubscribe</a> from The MMWA Briefing.`)}
    `,
    { brandLine: "The Mmwa Health Network", showIgnoreHint: false }
  );

  return { html, text };
}

export function subscriptionActivatedEmail(params: { planName: string; renewsOn: string }) {
  const text = `Hello,

Thank you for subscribing to MMWA Premium.

We're delighted to welcome you as a premium member of The Mmwa Health Network.

Your subscription gives you access to our premium health journalism, in-depth reporting, exclusive insights and carefully selected developments shaping healthcare across Africa and around the world.

Your support also helps strengthen our work and expand access to reliable health information.

Thank you for being part of our growing community. We're glad to have you with us.

Warm regards,
The Mmwa Health Network

Plan: ${params.planName}
Renews: ${params.renewsOn}`;

  const html = emailShell(
    `${hTitle("Thank you for subscribing to MMWA Premium", 22)}
     ${pBody("Hello,")}
     ${pBody("We're delighted to welcome you as a premium member of The Mmwa Health Network.")}
     ${pBody("Your subscription gives you access to our premium health journalism, in-depth reporting, exclusive insights and carefully selected developments shaping healthcare across Africa and around the world.")}
     ${pBody("Your support also helps strengthen our work and expand access to reliable health information.")}
     ${pBody("Thank you for being part of our growing community. We're glad to have you with us.", { mb: 20 })}
     ${pBody("Warm regards,<br/>The Mmwa Health Network", { mb: 16 })}
     ${pBody(`<span style="color:${EMAIL.footer};font-size:13px;">${escapeHtml(params.planName)} · Renews ${escapeHtml(params.renewsOn)}</span>`, { mb: 0 })}`
  );

  return {
    subject: "Thank you for subscribing to MMWA Premium",
    html,
    text,
  };
}

export function paymentFailedEmail(params: { planName: string }) {
  const text = `We could not process payment for your ${params.planName} membership. Please update your payment method to keep access.`;
  const html = emailShell(
    `${hTitle("Payment failed", 22)}
     ${pBody(`We could not process payment for your ${escapeHtml(params.planName)} membership. Please update your payment method to keep access.`, { mb: 0 })}`
  );
  return { subject: "Payment failed — Mmwa Health Network Premium", html, text };
}

export function renewalReminderEmail(params: { planName: string; renewsOn: string }) {
  const text = `Your ${params.planName} membership renews on ${params.renewsOn}.`;
  const html = emailShell(
    `${hTitle("Upcoming renewal", 22)}
     ${pBody(`Your ${escapeHtml(params.planName)} membership renews on ${escapeHtml(params.renewsOn)}.`, { mb: 0 })}`
  );
  return { subject: "Your membership renews soon", html, text };
}

/** Sent when a member cancels or when a subscription period ends. */
export function subscriptionEndedEmail(params: { planName: string; reason: "cancelled" | "expired" }) {
  const text = `Hello,

Your MMWA Premium subscription has been successfully cancelled.

Thank you for being a premium member of The Mmwa Health Network. We appreciate your support and the time you spent with us.

Your access to premium content will remain available until the end of your current billing period, if applicable. No further subscription payments will be taken.

We hope you will consider joining us again in the future.

Thank you for being part of our readership.

Warm regards,
The Mmwa Health Network`;

  const html = emailShell(
    `${hTitle("Your MMWA Premium subscription has been cancelled", 22)}
     ${pBody("Hello,")}
     ${pBody("Your MMWA Premium subscription has been successfully cancelled.")}
     ${pBody("Thank you for being a premium member of The Mmwa Health Network. We appreciate your support and the time you spent with us.")}
     ${pBody("Your access to premium content will remain available until the end of your current billing period, if applicable. No further subscription payments will be taken.")}
     ${pBody("We hope you will consider joining us again in the future.")}
     ${pBody("Thank you for being part of our readership.", { mb: 20 })}
     ${pBody("Warm regards,<br/>The Mmwa Health Network", { mb: 0 })}`
  );

  return {
    subject: "Your MMWA Premium subscription has been cancelled",
    html,
    text,
  };
}
