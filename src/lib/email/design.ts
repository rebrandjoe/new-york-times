/**
 * Shared email design system — The Mmwa Health Network.
 * Dark background, gold accents, Georgia headlines + Arial body.
 * Inline CSS only for Gmail / Outlook / Apple Mail.
 */

export const EMAIL = {
  bg: "#0a0a0a",
  text: "#f0ede7",
  muted: "#c4bfb6",
  footer: "#6b6560",
  accent: "#f0a83a",
  rule: "#2a2a2a",
  fontHead: "Georgia, 'Times New Roman', serif",
  fontBody: "Arial, Helvetica, sans-serif",
} as const;

/** Outer shell used by all branded emails. */
export function emailShell(bodyHtml: string, options?: { brandLine?: string; showIgnoreHint?: boolean }): string {
  const brand =
    options?.brandLine ??
    "The Mmwa Health Network · The MMWA Briefing";
  const ignore =
    options?.showIgnoreHint !== false
      ? `<p style="margin:28px 0 0;font-family:${EMAIL.fontBody};font-size:12px;line-height:1.5;color:${EMAIL.footer};">If you did not request this, you can ignore this email.</p>`
      : "";

  return `<div style="margin:0;padding:0;background:${EMAIL.bg};">
  <div style="font-family:${EMAIL.fontBody};background:${EMAIL.bg};color:${EMAIL.text};padding:32px 24px;max-width:560px;margin:0 auto;">
    <p style="font-family:${EMAIL.fontBody};color:${EMAIL.accent};font-weight:700;letter-spacing:0.12em;font-size:11px;text-transform:uppercase;margin:0 0 24px;">${brand}</p>
    ${bodyHtml}
    ${ignore}
  </div>
</div>`;
}

export function hTitle(text: string, sizePx = 22): string {
  return `<h1 style="font-family:${EMAIL.fontHead};font-size:${sizePx}px;font-weight:700;line-height:1.25;margin:0 0 16px;color:${EMAIL.text};">${text}</h1>`;
}

export function hSection(text: string, sizePx = 21): string {
  return `<h2 style="font-family:${EMAIL.fontHead};font-size:${sizePx}px;font-weight:700;line-height:1.3;margin:0 0 10px;color:${EMAIL.text};">${text}</h2>`;
}

export function pBody(text: string, options?: { muted?: boolean; mb?: number }): string {
  const color = options?.muted ? EMAIL.muted : EMAIL.text;
  const mb = options?.mb ?? 12;
  return `<p style="font-family:${EMAIL.fontBody};font-size:15px;font-weight:400;line-height:1.6;margin:0 0 ${mb}px;color:${color};">${text}</p>`;
}

export function pExcerpt(text: string): string {
  return `<p style="font-family:${EMAIL.fontBody};font-size:14px;font-weight:400;line-height:1.55;margin:0 0 12px;color:${EMAIL.muted};">${text}</p>`;
}

export function pFooter(text: string): string {
  return `<p style="font-family:${EMAIL.fontBody};font-size:12px;font-weight:400;line-height:1.5;margin:0;color:${EMAIL.footer};">${text}</p>`;
}

export function ctaButton(label: string, href: string): string {
  return `<p style="margin:0 0 28px;">
  <a href="${href}" style="display:inline-block;background:${EMAIL.accent};color:#0a0a0a;text-decoration:none;font-family:${EMAIL.fontBody};font-weight:700;font-size:14px;padding:12px 22px;border-radius:999px;">${label}</a>
</p>`;
}

export function textLink(label: string, href: string): string {
  return `<a href="${href}" style="color:${EMAIL.accent};font-family:${EMAIL.fontBody};font-size:14px;font-weight:700;text-decoration:none;">${label}</a>`;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
