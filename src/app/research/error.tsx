"use client";

export default function ResearchError({ error }: { error: Error & { digest?: string } }) {
  const safe = /Research Desk|NEXT_PUBLIC_RESEARCH|development project|production deployment/i.test(error.message)
    ? error.message
    : "The Research Desk could not be opened.";

  return (
    <main style={{ minHeight: "100vh", background: "#080808", color: "#fff", padding: "64px 20px" }}>
      <section style={{ maxWidth: 640, margin: "0 auto" }}>
        <p style={{ color: "#D71920", fontSize: 12, fontWeight: 700, letterSpacing: "0.12em" }}>RESEARCH DESK</p>
        <h1 style={{ margin: "12px 0", fontSize: 28 }}>The desk could not open</h1>
        <p style={{ color: "#ddd", lineHeight: 1.6 }}>{safe}</p>
        {error.digest && (
          <p style={{ color: "#888", fontSize: 13 }}>Reference {error.digest}</p>
        )}
      </section>
    </main>
  );
}