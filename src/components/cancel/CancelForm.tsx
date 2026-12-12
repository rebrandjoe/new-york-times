"use client";

import { useActionState } from "react";
import Link from "next/link";
import { submitCancelForm, type CancelFormState } from "@/lib/actions/cancel";
import type { CancelCopy } from "@/lib/cancel/types";

const initial: CancelFormState = { status: "idle" };

function SuccessView({
  copy,
  accessEndLabel,
}: {
  copy: CancelCopy;
  accessEndLabel?: string | null;
}) {
  return (
    <div className="text-center">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
        {copy.kind === "premium" ? "MMWA Premium" : "The MMWA Briefing"}
      </p>
      <h1 className="mt-4 font-serif text-3xl font-extrabold text-white sm:text-4xl">
        {copy.successHeading}
      </h1>
      {copy.successMessage.split("\n\n").map((para) => (
        <p
          key={para.slice(0, 24)}
          className="mx-auto mt-4 max-w-md font-sans text-[15px] leading-relaxed text-gray-secondary-light"
        >
          {para}
        </p>
      ))}
      {copy.kind === "premium" && accessEndLabel && (
        <p className="mx-auto mt-4 max-w-md font-sans text-[15px] text-offwhite">
          Premium access remains until <strong>{accessEndLabel}</strong>.
        </p>
      )}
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

export function CancelForm({ copy, token }: { copy: CancelCopy; token: string }) {
  const [state, action, pending] = useActionState(submitCancelForm, initial);

  if (state.status === "success" || state.status === "already") {
    return (
      <SuccessView
        copy={copy}
        accessEndLabel={state.accessEndLabel ?? copy.accessEndLabel}
      />
    );
  }

  return (
    <div className="mx-auto w-full max-w-md">
      <p className="text-center text-xs font-bold uppercase tracking-[0.2em] text-accent">
        {copy.kind === "premium" ? "MMWA Premium" : "The MMWA Briefing"}
      </p>
      <h1 className="mt-4 text-center font-serif text-3xl font-extrabold text-white sm:text-4xl">
        {copy.heading}
      </h1>
      <p className="mx-auto mt-5 max-w-md text-center font-sans text-[15px] leading-relaxed text-gray-secondary-light">
        {copy.supporting}
      </p>

      <form action={action} className="mt-10 space-y-6">
        <input type="hidden" name="kind" value={copy.kind} />
        <input type="hidden" name="token" value={token} />

        <div>
          <label htmlFor="cancel-reason" className="block font-sans text-sm font-semibold text-offwhite">
            {copy.dropdownLabel}
          </label>
          <select
            id="cancel-reason"
            name="reason"
            defaultValue=""
            className="focus-ring mt-2 w-full border border-charcoal bg-black px-4 py-3 font-sans text-[15px] text-offwhite"
          >
            <option value="">{copy.placeholder}</option>
            {copy.reasons.map((r) => (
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
          {pending ? "Please wait…" : copy.buttonLabel}
        </button>

        <p className="text-center font-sans text-[13px] leading-relaxed text-gray-muted">{copy.secondary}</p>
      </form>
    </div>
  );
}

export function CancelAlreadyView({ copy }: { copy: CancelCopy }) {
  return <SuccessView copy={copy} accessEndLabel={copy.accessEndLabel} />;
}
