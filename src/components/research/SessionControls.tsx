"use client";

import { useState, useTransition } from "react";
import {
  addUrlSourceAction,
  generateDraftAction,
  runInvestigationAction,
} from "@/lib/research/actions";

export function SessionControls({ sessionId }: { sessionId: string }) {
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [url, setUrl] = useState("");

  function run(action: () => Promise<{ status: string; message?: string }>) {
    setMessage(null);
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (result.status === "error") setError(result.message ?? "Failed.");
      else setMessage(result.message ?? "Done.");
    });
  }

  return (
    <div className="space-y-4 border border-white/10 bg-charcoal-deep/40 p-4">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() => run(() => runInvestigationAction(sessionId))}
          className="focus-ring bg-accent px-4 py-2 text-sm font-bold text-black disabled:opacity-50"
        >
          Run investigation
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => run(() => generateDraftAction(sessionId))}
          className="focus-ring border border-accent px-4 py-2 text-sm font-medium text-accent disabled:opacity-50"
        >
          Generate private draft
        </button>
      </div>
      <form
        className="flex flex-col gap-2 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          if (!url.trim()) return;
          const fd = new FormData();
          fd.set("url", url.trim());
          run(() => addUrlSourceAction(sessionId, fd));
          setUrl("");
        }}
      >
        <input
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Add source URL"
          className="focus-ring flex-1 border border-white/10 bg-black px-3 py-2 text-sm text-offwhite"
        />
        <button
          type="submit"
          disabled={pending || !url.trim()}
          className="focus-ring border border-white/20 px-4 py-2 text-sm text-offwhite disabled:opacity-50"
        >
          Add URL
        </button>
      </form>
      {error ? (
        <p className="text-sm text-live-red" role="alert">
          {error}
        </p>
      ) : null}
      {message ? <p className="text-sm text-success">{message}</p> : null}
      <p className="text-xs text-gray-muted">
        Nothing on this page is published. Transfer finished writing into the CMS only after explicit
        editorial approval.
      </p>
    </div>
  );
}
