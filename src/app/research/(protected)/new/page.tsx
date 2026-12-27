"use client";

import { useActionState } from "react";
import { initialResearchAuthState } from "@/lib/research/auth-state";
import { createResearchSessionAction } from "@/lib/research/sessions";

export default function ResearchInputPage() {
  const [state, action] = useActionState(createResearchSessionAction, initialResearchAuthState);

  return (
    <>
      <p className="rd-kicker">Research input</p>
      <h1 className="rd-title">Open a session</h1>
      <p className="rd-lead">
        Record the story you want to investigate. This saves a session only. It does not search the
        web or draft an article.
      </p>
      <form action={action} className="rd-form">
        <label>
          Title
          <input name="title" required maxLength={180} placeholder="Working headline" />
        </label>
        <label>
          Topic
          <input name="topic" maxLength={180} placeholder="Disease, policy, institution" />
        </label>
        <label>
          Seed link
          <input name="seedUrl" type="url" placeholder="https://" />
        </label>
        {state.status === "error" && state.message && (
          <div className="rd-alert" role="alert">
            <strong>Error</strong>
            {state.message}
          </div>
        )}
        <button type="submit" className="rd-btn">
          Save session
        </button>
      </form>
    </>
  );
}
