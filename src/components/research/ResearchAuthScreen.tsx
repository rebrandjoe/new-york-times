"use client";

import { useActionState, useState } from "react";
import { researchSignInAction } from "@/lib/research/auth";
import { initialResearchAuthState } from "@/lib/research/auth-state";

export function ResearchAuthScreen({ redirectTo }: { mode?: "sign-in"; redirectTo: string }) {
  const [signInState, signInFormAction] = useActionState(researchSignInAction, initialResearchAuthState);
  const [visible, setVisible] = useState(false);

  return (
    <div className="rd-auth">
      <div className="rd-auth-card">
        <p className="rd-kicker">Research Desk</p>
        <h1 className="rd-title" style={{ fontSize: 34 }}>Sign in</h1>
        <p className="rd-lead">
          This sign-in is only for the authorized Research Desk administrator. It does not open the public website account.
        </p>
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
      </div>
    </div>
  );
}