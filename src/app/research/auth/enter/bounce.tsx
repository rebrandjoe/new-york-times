"use client";

import { useEffect } from "react";

export function ResearchAuthBounce({
  token,
  type,
  next,
}: {
  token: string;
  type: string;
  next: string;
}) {
  useEffect(() => {
    const callback = new URL("/research/auth/callback", window.location.origin);
    callback.searchParams.set("token_hash", token);
    callback.searchParams.set("type", type);
    callback.searchParams.set("next", next);
    window.location.replace(callback.toString());
  }, [token, type, next]);

  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#080808", color: "#F5F1E8", fontFamily: "Arial, Helvetica, sans-serif" }}>
      <p style={{ fontSize: 15 }}>Opening Research Desk…</p>
    </main>
  );
}
