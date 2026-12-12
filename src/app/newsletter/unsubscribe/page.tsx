import { redirect } from "next/navigation";

/**
 * Legacy newsletter unsubscribe URL — forwards to the shared cancel page.
 * Keeps existing email links working.
 */
export default async function NewsletterUnsubscribeRedirect({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  const q = new URLSearchParams();
  q.set("kind", "newsletter");
  if (token) q.set("token", token);
  redirect(`/cancel?${q.toString()}`);
}
