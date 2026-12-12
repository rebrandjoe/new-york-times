function wrap(bodyHtml: string): string {
  return `<div style="font-family:Georgia,serif;background:#0a0a0a;color:#f0ede7;padding:32px;max-width:560px;margin:0 auto;">
    <p style="color:#f0a83a;font-weight:bold;letter-spacing:0.12em;font-size:11px;text-transform:uppercase;margin:0 0 24px;">The Mmwa Health Network · The MMWA Briefing</p>
    ${bodyHtml}
    <p style="margin-top:32px;font-size:12px;color:#6b6560;line-height:1.5;">If you did not request this, you can ignore this email.</p>
  </div>`;
}

export function newsletterConfirmEmail(params: { confirmUrl: string }) {
  const text = `Confirm your subscription\n\nThank you for joining The MMWA Briefing — from The Mmwa Health Network.\n\nStay ahead of the latest health news, research, policy developments and emerging health stories across Africa and around the world.\n\nPlease confirm your email to receive future briefings.\n\nConfirm your subscription:\n${params.confirmUrl}\n\nThe Mmwa Health Network\n\nIf you did not request this, you can ignore this email.`;

  const html = wrap(
    `<h1 style="font-size:22px;font-weight:normal;margin:0 0 16px;color:#f0ede7;">Confirm your subscription</h1>
     <p style="font-size:16px;line-height:1.6;margin:0 0 12px;color:#f0ede7;">Thank you for joining <strong>The MMWA Briefing</strong> — from The Mmwa Health Network.</p>
     <p style="font-size:16px;line-height:1.6;margin:0 0 12px;color:#c4bfb6;">Stay ahead of the latest health news, research, policy developments and emerging health stories across Africa and around the world.</p>
     <p style="font-size:16px;line-height:1.6;margin:0 0 24px;color:#f0ede7;">Please confirm your email to receive future briefings.</p>
     <p style="margin:0 0 28px;">
       <a href="${params.confirmUrl}" style="display:inline-block;background:#f0a83a;color:#0a0a0a;text-decoration:none;font-family:system-ui,sans-serif;font-weight:700;font-size:14px;padding:12px 22px;border-radius:999px;">Confirm your subscription</a>
     </p>
     <p style="font-size:13px;line-height:1.5;color:#6b6560;margin:0 0 20px;">Or copy this link into your browser:<br/>
       <a href="${params.confirmUrl}" style="color:#f0a83a;word-break:break-all;">${params.confirmUrl}</a>
     </p>
     <p style="font-size:15px;line-height:1.6;margin:0;color:#f0ede7;">The Mmwa Health Network</p>`
  );
  return {
    subject: "Confirm your subscription to The MMWA Briefing",
    html,
    text,
  };
}

export function newsletterWelcomeEmail() {
  const text = `Welcome to The MMWA Briefing!\n\nThank you for subscribing! We're delighted to have you as part of our growing readership.\n\nThrough The MMWA Briefing, you'll receive important health news, developments and insights shaping healthcare across Africa and around the world.\n\nWe're glad you're here, and we look forward to keeping you informed.\n\nWarm regards,\nThe Mmwa Health Network`;

  const html = wrap(
    `<h1 style="font-size:22px;font-weight:normal;margin:0 0 16px;color:#f0ede7;">Welcome to The MMWA Briefing!</h1>
     <p style="font-size:16px;line-height:1.6;margin:0 0 12px;color:#f0ede7;">Thank you for subscribing! We're delighted to have you as part of our growing readership.</p>
     <p style="font-size:16px;line-height:1.6;margin:0 0 12px;color:#c4bfb6;">Through The MMWA Briefing, you'll receive important health news, developments and insights shaping healthcare across Africa and around the world.</p>
     <p style="font-size:16px;line-height:1.6;margin:0 0 24px;color:#f0ede7;">We're glad you're here, and we look forward to keeping you informed.</p>
     <p style="font-size:15px;line-height:1.6;margin:0;color:#f0ede7;">Warm regards,<br/>The Mmwa Health Network</p>`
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
  const introText = `Here is The MMWA Briefing for ${params.rangeLabel} — the health stories that mattered this week from Kenya, Africa and around the world.`;

  const articleText = params.articles
    .map(
      (a, i) =>
        `${i + 1}. ${a.title}\n${a.excerpt}\nRead more: ${a.href}\n`
    )
    .join("\n");

  const text = `The MMWA Briefing – Weekly Edition\n${params.rangeLabel}\n\n${introText}\n\n${articleText}\n\nThank you for reading.\nThe Mmwa Health Network\nIf it's health, it's here.\n\nUnsubscribe: ${params.unsubscribeUrl}`;

  const articlesHtml = params.articles
    .map((a) => {
      const img = a.imageUrl
        ? `<img src="${a.imageUrl}" alt="" width="520" style="display:block;width:100%;max-width:520px;height:auto;border:0;margin:0 0 12px;" />`
        : "";
      return `<div style="margin:0 0 28px;padding:0 0 24px;border-bottom:1px solid #2a2a2a;">
        ${img}
        <h2 style="font-size:18px;font-weight:normal;margin:0 0 8px;line-height:1.35;">
          <a href="${a.href}" style="color:#f0ede7;text-decoration:none;">${a.title}</a>
        </h2>
        <p style="font-size:14px;line-height:1.55;margin:0 0 12px;color:#c4bfb6;">${a.excerpt}</p>
        <p style="margin:0;">
          <a href="${a.href}" style="color:#f0a83a;font-family:system-ui,sans-serif;font-size:13px;font-weight:700;text-decoration:none;">Read full story →</a>
        </p>
      </div>`;
    })
    .join("");

  const html = `<div style="font-family:Georgia,serif;background:#0a0a0a;color:#f0ede7;padding:32px;max-width:560px;margin:0 auto;">
    <p style="color:#f0a83a;font-weight:bold;letter-spacing:0.12em;font-size:11px;text-transform:uppercase;margin:0 0 8px;">The Mmwa Health Network</p>
    <h1 style="font-size:24px;font-weight:normal;margin:0 0 6px;color:#f0ede7;">The MMWA Briefing – Weekly Edition</h1>
    <p style="font-size:13px;color:#6b6560;margin:0 0 24px;">${params.rangeLabel}</p>
    <p style="font-size:16px;line-height:1.6;margin:0 0 28px;color:#f0ede7;">${introText}</p>
    ${articlesHtml}
    <p style="font-size:15px;line-height:1.6;margin:28px 0 8px;color:#f0ede7;">Thank you for reading.</p>
    <p style="font-size:15px;line-height:1.6;margin:0 0 4px;color:#f0ede7;">The Mmwa Health Network</p>
    <p style="font-size:13px;color:#f0a83a;margin:0 0 28px;">If it's health, it's here.</p>
    <p style="font-size:12px;color:#6b6560;line-height:1.5;margin:0;">
      <a href="${params.unsubscribeUrl}" style="color:#6b6560;">Unsubscribe</a> from The MMWA Briefing.
    </p>
  </div>`;

  return { html, text };
}

export function subscriptionActivatedEmail(params: { planName: string; renewsOn: string }) {
  const text = `Welcome to The Mmwa Health Network Premium.\n\nYour ${params.planName} membership is active. You now have full access to premium content across The Mmwa Health Network.\n\nRenews: ${params.renewsOn}`;
  const html = wrap(
    `<h1 style="font-size:22px;font-weight:normal;margin:0 0 16px;color:#f0ede7;">Welcome to The Mmwa Health Network Premium</h1>
     <p style="font-size:16px;line-height:1.6;color:#f0ede7;">Your ${params.planName} membership is active. You now have full access to premium content across The Mmwa Health Network.</p>
     <p style="color:#a39d93;font-size:14px;">Renews: ${params.renewsOn}</p>`
  );
  return { subject: "Your Mmwa Health Network Premium membership is active", html, text };
}

export function paymentFailedEmail(params: { planName: string }) {
  const text = `We could not process payment for your ${params.planName} membership. Please update your payment method to keep access.`;
  const html = wrap(
    `<h1 style="font-size:22px;font-weight:normal;margin:0 0 16px;color:#f0ede7;">Payment failed</h1>
     <p style="font-size:16px;line-height:1.6;color:#f0ede7;">We could not process payment for your ${params.planName} membership. Please update your payment method to keep access.</p>`
  );
  return { subject: "Payment failed — Mmwa Health Network Premium", html, text };
}

export function renewalReminderEmail(params: { planName: string; renewsOn: string }) {
  const text = `Your ${params.planName} membership renews on ${params.renewsOn}.`;
  const html = wrap(
    `<h1 style="font-size:22px;font-weight:normal;margin:0 0 16px;color:#f0ede7;">Upcoming renewal</h1>
     <p style="font-size:16px;line-height:1.6;color:#f0ede7;">Your ${params.planName} membership renews on ${params.renewsOn}.</p>`
  );
  return { subject: "Your membership renews soon", html, text };
}

export function subscriptionEndedEmail(params: { planName: string; reason: "cancelled" | "expired" }) {
  const text =
    params.reason === "cancelled"
      ? `Your ${params.planName} membership has been cancelled.`
      : `Your ${params.planName} membership has ended.`;
  const html = wrap(
    `<h1 style="font-size:22px;font-weight:normal;margin:0 0 16px;color:#f0ede7;">Membership ended</h1>
     <p style="font-size:16px;line-height:1.6;color:#f0ede7;">${text}</p>`
  );
  return { subject: "Your Mmwa Health Network membership has ended", html, text };
}
