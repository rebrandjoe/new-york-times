"use client";

import { useActionState } from "react";
import Link from "next/link";
import { submitUnsubscribeForm, UNSUBSCRIBE_REASONS } from "@/lib/actions/newsletter";

const initial = { status: "idle" as const };

export function UnsubscribeForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(submitUnsubscribeForm, initial);

  if (state.status === "success" || state.status === "already") {
    return (
      <div className="text-center">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">The MMWA Briefing</p>
        <h1 className="mt-4 font-serif text-3xl font-extrabold text-white sm:text-4xl">
          You&apos;ve been unsubscribed.
        </h1>
        <p className="mx-auto mt-5 max-w-md font-sans text-[15px] leading-relaxed text-gray-secondary-light">
          You have successfully unsubscribed from The MMWA Briefing. You will no longer receive our
          weekly newsletter.
        </p>
        <p className="mx-auto mt-4 max-w-md font-sans text-[15px] leading-relaxed text-gray-secondary-light">
          Thank you for being part of our readership. We appreciate your time with us.
        </p>
        <p className="mt-8 font-sans text-[15px] text-offwhite">The Mmwa Health Network</p>
        <Link
          href="/"
          className="focus-ring mt-8 inline-block border border-charcoal px-6 py-3 text-sm font-semibold text-offwhite hover:border-accent hover:text-accent"
        >
          Visit The Mmwa Health Network
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-md">
      <p className="text-center text-xs font-bold uppercase tracking-[0.2em] text-accent">
        The MMWA Briefing
      </p>
      <h1 className="mt-4 text-center font-serif text-3xl font-extrabold text-white sm:text-4xl">
        We&apos;re sorry to see you go.
      </h1>
      <p className="mx-auto mt-5 max-w-md text-center font-sans text-[15px] leading-relaxed text-gray-secondary-light">
        Before you unsubscribe from The MMWA Briefing, could you tell us why you&apos;re leaving?
        Your feedback will help The Mmwa Health Network improve its newsletter.
      </p>

      <form action={action} className="mt-10 space-y-6">
        <input type="hidden" name="token" value={token} />

        <div>
          <label
            htmlFor="unsub-reason"
            className="block font-sans text-sm font-semibold text-offwhite"
          >
            Why are you unsubscribing?
          </label>
          <select
            id="unsub-reason"
            name="reason"
            defaultValue=""
            className="focus-ring mt-2 w-full border border-charcoal bg-black px-4 py-3 font-sans text-[15px] text-offwhite"
          >
            <option value="">Select a reason (optional)</option>
            {UNSUBSCRIBE_REASONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        {state.status === "error" && (
          <p role="alert" className="border border-live-red/40 bg-live-red/10 px-4 py-3 text-sm text-live-red">
            {state.message}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="focus-ring w-full bg-accent px-6 py-3 font-sans text-sm font-bold text-black transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {pending ? "Unsubscribing…" : "Unsubscribe"}
        </button>

        <p className="text-center font-sans text-[13px] leading-relaxed text-gray-muted">
          Changed your mind? You can continue receiving The MMWA Briefing by keeping your
          subscription active.
        </p>
      </form>
    </div>
  );
}
