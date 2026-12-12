"use client";

import { useState, useTransition } from "react";
import type { WeeklyPreview } from "@/lib/newsletter/weekly-send";
import {
  adminSendTestNewsletter,
  adminSendWeeklyNewsletter,
  adminSetNewsletterAutoSend,
} from "@/lib/actions/admin-newsletter";

export function NewsletterAdminClient({
  preview,
  recentEditions,
}: {
  preview: WeeklyPreview;
  recentEditions: {
    week_key: string;
    status: string;
    recipient_count: number;
    success_count: number;
    failure_count: number;
    sent_at: string | null;
    article_ids: string[];
  }[];
}) {
  const [auto, setAuto] = useState(preview.autoSendEnabled);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function run(action: () => Promise<{ ok: boolean; message?: string }>) {
    startTransition(async () => {
      const res = await action();
      setMessage(res.message ?? (res.ok ? "Done." : "Failed."));
    });
  }

  return (
    <div className="mt-10 space-y-10">
      {message && (
        <p className="border border-charcoal bg-charcoal-deep px-4 py-3 text-sm text-offwhite" role="status">
          {message}
        </p>
      )}

      <section className="border border-charcoal bg-charcoal-deep p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-[0.15em] text-accent">Automatic delivery</h2>
            <p className="mt-2 text-sm text-gray-secondary-light">
              Sunday 18:00 Africa/Nairobi · subject: {preview.subject}
            </p>
          </div>
          <label className="flex items-center gap-3 text-sm text-offwhite">
            <input
              type="checkbox"
              checked={auto}
              disabled={pending}
              onChange={(e) => {
                const next = e.target.checked;
                setAuto(next);
                run(async () => {
                  await adminSetNewsletterAutoSend(next);
                  return { ok: true, message: next ? "Auto-send enabled." : "Auto-send disabled." };
                });
              }}
              className="h-4 w-4 accent-accent"
            />
            Auto-send weekly briefing
          </label>
        </div>
      </section>

      <section className="border border-charcoal bg-charcoal-deep p-6">
        <h2 className="text-xs font-bold uppercase tracking-[0.15em] text-accent">This week’s edition</h2>
        <p className="mt-2 text-sm text-gray-secondary-light">{preview.rangeLabel}</p>
        <p className="mt-1 text-sm text-gray-muted">
          {preview.alreadySent ? "Status: already sent" : "Status: not sent yet"} ·{" "}
          {preview.articles.length} article{preview.articles.length === 1 ? "" : "s"}
        </p>

        <ul className="mt-6 space-y-4">
          {preview.articles.length === 0 && (
            <li className="text-sm text-gray-muted">No published articles in this week’s window.</li>
          )}
          {preview.articles.map((a) => (
            <li key={a.id} className="border-b border-charcoal pb-4">
              <a href={a.href} className="font-semibold text-white hover:text-accent" target="_blank" rel="noreferrer">
                {a.title}
              </a>
              <p className="mt-1 text-sm text-gray-secondary-light">{a.excerpt}</p>
            </li>
          ))}
        </ul>

        <div className="mt-8 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={pending}
            onClick={() => run(adminSendTestNewsletter)}
            className="focus-ring border border-charcoal px-4 py-2 text-sm font-semibold text-offwhite hover:border-accent hover:text-accent disabled:opacity-50"
          >
            Send test to me
          </button>
          <button
            type="button"
            disabled={pending || preview.articles.length === 0}
            onClick={() => run(() => adminSendWeeklyNewsletter(false))}
            className="focus-ring bg-accent px-4 py-2 text-sm font-bold text-black hover:opacity-90 disabled:opacity-50"
          >
            Send weekly briefing now
          </button>
        </div>
      </section>

      <section>
        <h2 className="text-xs font-bold uppercase tracking-[0.15em] text-gray-muted">Recent editions</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b border-charcoal text-gray-muted">
                <th className="py-2 pr-4 font-semibold">Week</th>
                <th className="py-2 pr-4 font-semibold">Status</th>
                <th className="py-2 pr-4 font-semibold">Articles</th>
                <th className="py-2 pr-4 font-semibold">Sent</th>
                <th className="py-2 font-semibold">When</th>
              </tr>
            </thead>
            <tbody>
              {recentEditions.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-4 text-gray-muted">
                    No editions recorded yet.
                  </td>
                </tr>
              )}
              {recentEditions.map((e) => (
                <tr key={e.week_key} className="border-b border-charcoal/60">
                  <td className="py-2 pr-4 text-offwhite">{e.week_key}</td>
                  <td className="py-2 pr-4 text-offwhite">{e.status}</td>
                  <td className="py-2 pr-4 text-offwhite">{e.article_ids?.length ?? 0}</td>
                  <td className="py-2 pr-4 text-offwhite">
                    {e.success_count}/{e.recipient_count}
                    {e.failure_count ? ` (${e.failure_count} failed)` : ""}
                  </td>
                  <td className="py-2 text-gray-muted">
                    {e.sent_at ? new Date(e.sent_at).toLocaleString() : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
