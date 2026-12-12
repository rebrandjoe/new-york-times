import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMySubscription, getMyPaymentHistory, isSubscriptionCurrentlyActive } from "@/lib/premium/access";
import { signOutAction } from "@/lib/actions/auth";
import { CancelRenewalButton } from "@/components/account/CancelRenewalButton";
import { ensureSubscriptionCancelToken } from "@/lib/cancel/service";

export const metadata: Metadata = {
  title: "Account",
  robots: { index: false, follow: false },
};

function formatDate(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

const STATUS_LABELS: Record<string, string> = {
  active: "Active",
  trial: "Trial",
  pending: "Pending",
  cancelled: "Cancels at period end",
  expired: "Expired",
  payment_failed: "Payment failed",
  suspended: "Suspended",
};

export default async function AccountPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/sign-in?redirectTo=/account");

  const [subscription, payments] = await Promise.all([
    getMySubscription(user.id),
    getMyPaymentHistory(user.id),
  ]);

  const fullName = (user.user_metadata?.full_name as string | undefined)?.trim();
  const isCurrentlyActive = isSubscriptionCurrentlyActive(subscription);

  let premiumCancelHref: string | null = null;
  if (subscription?.id && isCurrentlyActive && !subscription.cancelAtPeriodEnd) {
    const token = await ensureSubscriptionCancelToken(subscription.id);
    if (token) {
      premiumCancelHref = `/cancel?kind=premium&token=${encodeURIComponent(token)}`;
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">Account</p>
      <h1 className="mt-3 font-serif text-3xl font-extrabold text-white sm:text-4xl">Your Account</h1>

      <section className="mt-10 border border-charcoal bg-charcoal-deep p-6">
        <h2 className="font-serif text-lg font-bold text-white">Profile</h2>
        <dl className="mt-4 space-y-2 text-sm">
          {fullName && (
            <div className="flex justify-between gap-4">
              <dt className="text-gray-muted">Name</dt>
              <dd className="text-offwhite">{fullName}</dd>
            </div>
          )}
          <div className="flex justify-between gap-4">
            <dt className="text-gray-muted">Email</dt>
            <dd className="text-offwhite">{user.email}</dd>
          </div>
        </dl>
        <form action={signOutAction} className="mt-4">
          <button type="submit" className="focus-ring text-sm font-semibold text-gray-secondary-light hover:text-accent">
            Sign out
          </button>
        </form>
      </section>

      <section className="mt-6 border border-charcoal bg-charcoal-deep p-6">
        <h2 className="font-serif text-lg font-bold text-white">Membership</h2>

        {!subscription ? (
          <>
            <p className="mt-3 text-sm text-gray-secondary-light">
              You don&apos;t have an MMWA Premium membership yet.
            </p>
            <Link
              href="/premium"
              className="focus-ring mt-4 inline-block bg-accent px-5 py-2.5 text-sm font-bold text-black hover:opacity-90"
            >
              View plans
            </Link>
          </>
        ) : (
          <>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-gray-muted">Status</dt>
                <dd className="text-offwhite">
                  {subscription.cancelAtPeriodEnd
                    ? "Cancels at period end"
                    : STATUS_LABELS[subscription.status] ?? subscription.status}
                </dd>
              </div>
              {subscription.planName && (
                <div className="flex justify-between gap-4">
                  <dt className="text-gray-muted">Plan</dt>
                  <dd className="text-offwhite">{subscription.planName}</dd>
                </div>
              )}
              <div className="flex justify-between gap-4">
                <dt className="text-gray-muted">Current period ends</dt>
                <dd className="text-offwhite">{formatDate(subscription.currentPeriodEnd)}</dd>
              </div>
            </dl>
            {isCurrentlyActive && !subscription.cancelAtPeriodEnd && premiumCancelHref && (
              <div className="mt-6">
                <CancelRenewalButton cancelHref={premiumCancelHref} />
              </div>
            )}
          </>
        )}
      </section>

      {payments.length > 0 && (
        <section className="mt-6 border border-charcoal bg-charcoal-deep p-6">
          <h2 className="font-serif text-lg font-bold text-white">Payments</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {payments.map((p) => (
              <li key={p.id} className="flex justify-between gap-4 border-b border-charcoal/60 py-2">
                <span className="text-gray-muted">{formatDate(p.createdAt)}</span>
                <span className="text-offwhite">{p.status}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
