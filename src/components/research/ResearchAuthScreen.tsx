"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { researchSignInAction, researchSignUpAction } from "@/lib/research/auth";
import { initialResearchAuthState } from "@/lib/research/auth-state";

type Mode = "sign-in" | "sign-up";

function withRedirect(path: string, redirectTo: string) {
  if (!redirectTo) return path;
  return `${path}?redirectTo=${encodeURIComponent(redirectTo)}`;
}

export function ResearchAuthScreen({ mode, redirectTo }: { mode: Mode; redirectTo: string }) {
  const [signInState, signInFormAction] = useActionState(researchSignInAction, initialResearchAuthState);
  const [signUpState, signUpFormAction] = useActionState(researchSignUpAction, initialResearchAuthState);
  const [visible, setVisible] = useState(false);

  return (
    <div className="rd-auth">
      <div className="rd-auth-card">
        <p className="rd-kicker">Research Desk</p>
        <h1 className="rd-title" style={{ fontSize: 34 }}>
          {mode === "sign-in" ? "Sign in" : "Create an account"}
        </h1>
        <p className="rd-lead">
          This sign-in is only for the Research Desk. It does not open the public website account.
        </p>
        <div className="rd-tabs" role="tablist" aria-label="Research Desk sign in or create account">
          <Link href={withRedirect("/research/sign-in", redirectTo)} role="tab" aria-selected={mode === "sign-in"}>
            Sign in
          </Link>
          <Link href={withRedirect("/research/sign-up", redirectTo)} role="tab" aria-selected={mode === "sign-up"}>
            Create account
          </Link>
        </div>
        {mode === "sign-in" ? (
          <form action={signInFormAction} className="rd-form">
            <input type="hidden" name="redirectTo" value={redirectTo} />
            <label>
              Email
              <input id="research-email" name="email" type="email" autoComplete="email" required />
            </label>
            <label>
              Password
              <input
                id="research-password"
                name="password"
                type={visible ? "text" : "password"}
                autoComplete="current-password"
                required
              />
            </label>
            <button type="button" className="rd-btn-ghost" onClick={() => setVisible((v) => !v)}>
              {visible ? "Hide password" : "Show password"}
            </button>
            {signInState.status === "error" && signInState.message && (
              <div className="rd-alert" role="alert">
                <strong>Error</strong>
                {signInState.message}
              </div>
            )}
            <button type="submit" className="rd-btn">
              Sign in
            </button>
          </form>
        ) : (
          <form action={signUpFormAction} className="rd-form">
            <input type="hidden" name="redirectTo" value={redirectTo} />
            <label>
              Full name
              <input name="fullName" autoComplete="name" required />
            </label>
            <label>
              Email
              <input name="email" type="email" autoComplete="email" required />
            </label>
            <label>
              Password
              <input name="password" type={visible ? "text" : "password"} autoComplete="new-password" required />
            </label>
            <label>
              Confirm password
              <input name="confirmPassword" type={visible ? "text" : "password"} autoComplete="new-password" required />
            </label>
            <button type="button" className="rd-btn-ghost" onClick={() => setVisible((v) => !v)}>
              {visible ? "Hide passwords" : "Show passwords"}
            </button>
            {signUpState.status === "error" && signUpState.message && (
              <div className="rd-alert" role="alert">
                <strong>Error</strong>
                {signUpState.message}
              </div>
            )}
            {signUpState.status === "success" && signUpState.message && (
              <p className="rd-status rd-status-ok" role="status">
                <span aria-hidden="true">●</span>
                <span>Completed: {signUpState.message}</span>
              </p>
            )}
            <button type="submit" className="rd-btn">
              Create account
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
