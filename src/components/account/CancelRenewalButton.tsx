"use client";

import Link from "next/link";

/**
 * Routes the member to the shared cancellation page (feedback + cancel at period end).
 * Token is issued server-side on the account page.
 */
export function CancelRenewalButton({ cancelHref }: { cancelHref: string }) {
  return (
    <Link
      href={cancelHref}
      className="focus-ring inline-block border border-charcoal px-4 py-2 text-sm font-semibold text-offwhite hover:border-live-red hover:text-live-red"
    >
      Cancel renewal
    </Link>
  );
}
