"use client";

import { useActionState } from "react";
import Link from "next/link";
import { FormField } from "@/components/form/FormField";
import { FormMessage } from "@/components/form/FormMessage";
import { PasswordField } from "@/components/form/PasswordField";
import { SubmitButton } from "@/components/form/SubmitButton";
import { SuccessMessage } from "@/components/form/SuccessMessage";
import {
  researchSignInAction,
  researchSignUpAction,
} from "@/lib/research/auth";
import { initialResearchAuthState } from "@/lib/research/auth-state";

type Mode = "sign-in" | "sign-up";

function withRedirect(path: string, redirectTo: string) {
  if (!redirectTo) return path;
  return `${path}?redirectTo=${encodeURIComponent(redirectTo)}`;
}

export function ResearchAuthScreen({ mode, redirectTo }: { mode: Mode; redirectTo: string }) {
  const [signInState, signInFormAction] = useActionState(researchSignInAction, initialResearchAuthState);
  const [signUpState, signUpFormAction] = useActionState(researchSignUpAction, initialResearchAuthState);

  return (
    <div className="mx-auto flex min-h-[80vh] max-w-md flex-col justify-center px-4 py-16">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">Research Desk</p>
      <h1 className="mt-3 font-serif text-4xl font-extrabold text-white">
        {mode === "sign-in" ? "Sign in" : "Create a Research Desk account"}
      </h1>
      <p className="mt-3 text-sm text-gray-secondary-light">
        This sign-in is only for the Research Desk. It does not use the public website account.
      </p>

      <div role="tablist" aria-label="Research Desk sign in or create account" className="mt-8 flex border-b border-charcoal">
        <Link
          href={withRedirect("/research/sign-in", redirectTo)}
          role="tab"
          aria-selected={mode === "sign-in"}
          className={`flex-1 border-b-2 px-4 py-3 text-center text-sm font-bold ${
            mode === "sign-in" ? "border-accent text-accent" : "border-transparent text-gray-secondary"
          }`}
        >
          Sign in
        </Link>
        <Link
          href={withRedirect("/research/sign-up", redirectTo)}
          role="tab"
          aria-selected={mode === "sign-up"}
          className={`flex-1 border-b-2 px-4 py-3 text-center text-sm font-bold ${
            mode === "sign-up" ? "border-accent text-accent" : "border-transparent text-gray-secondary"
          }`}
        >
          Create account
        </Link>
      </div>

      <div className="border border-t-0 border-white/10 bg-charcoal p-6 sm:p-8">
        {mode === "sign-in" ? (
          <form action={signInFormAction} className="flex flex-col gap-5" noValidate>
            <input type="hidden" name="redirectTo" value={redirectTo} />
            <FormField id="research-email" name="email" label="Email" type="email" autoComplete="email" />
            <PasswordField
              id="research-password"
              name="password"
              label="Password"
              autoComplete="current-password"
            />
            <FormMessage status={signInState.status} message={signInState.message} />
            <SubmitButton>Sign in</SubmitButton>
          </form>
        ) : (
          <form action={signUpFormAction} className="flex flex-col gap-5" noValidate>
            <input type="hidden" name="redirectTo" value={redirectTo} />
            <FormField id="research-name" name="fullName" label="Full name" autoComplete="name" />
            <FormField id="research-email" name="email" label="Email" type="email" autoComplete="email" />
            <PasswordField
              id="research-password"
              name="password"
              label="Password"
              autoComplete="new-password"
            />
            <PasswordField
              id="research-confirm"
              name="confirmPassword"
              label="Confirm password"
              autoComplete="new-password"
            />
            {signUpState.status === "success" && signUpState.message ? (
              <SuccessMessage>{signUpState.message}</SuccessMessage>
            ) : (
              <FormMessage status={signUpState.status} message={signUpState.message} />
            )}
            <SubmitButton>Create account</SubmitButton>
          </form>
        )}
      </div>
    </div>
  );
}
