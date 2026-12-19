"use client";

import { useActionState } from "react";
import {
  createResearchSessionAction,
  type ResearchActionState,
} from "@/lib/research/actions";

const initial: ResearchActionState = { status: "idle" };

export function CreateSessionForm() {
  const [state, action, pending] = useActionState(createResearchSessionAction, initial);

  return (
    <form action={action} className="space-y-4">
      <div>
        <label htmlFor="topic" className="block text-xs font-bold uppercase tracking-wider text-gray-muted">
          Topic or question
        </label>
        <input
          id="topic"
          name="topic"
          type="text"
          placeholder="e.g. WHO Executive Board 2027 composition"
          className="focus-ring mt-1 w-full border border-white/10 bg-black px-3 py-2 text-sm text-offwhite"
        />
      </div>
      <div>
        <label htmlFor="seedUrl" className="block text-xs font-bold uppercase tracking-wider text-gray-muted">
          Source URL (optional)
        </label>
        <input
          id="seedUrl"
          name="seedUrl"
          type="url"
          placeholder="https://"
          className="focus-ring mt-1 w-full border border-white/10 bg-black px-3 py-2 text-sm text-offwhite"
        />
      </div>
      <div>
        <label htmlFor="title" className="block text-xs font-bold uppercase tracking-wider text-gray-muted">
          Session title (optional)
        </label>
        <input
          id="title"
          name="title"
          type="text"
          className="focus-ring mt-1 w-full border border-white/10 bg-black px-3 py-2 text-sm text-offwhite"
        />
      </div>
      {state.status === "error" && (
        <p className="text-sm text-live-red" role="alert">
          {state.message}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="focus-ring bg-accent px-5 py-2.5 text-sm font-bold text-black disabled:opacity-50"
      >
        {pending ? "Creating…" : "Create session"}
      </button>
    </form>
  );
}
