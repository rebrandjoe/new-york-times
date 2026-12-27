export type PanelSource = {
  id: string;
  title: string;
  url: string | null;
  institution: string | null;
  publishedAt: string | null;
  state: "viewed" | "found" | "failed";
  preview: string;
};

const UNREAD = "This page was not retrieved in full.";

export function describeSources(
  sources: { id: string; title: string; url: string | null; institution: string | null; published_at?: string | null }[],
  passages: { source_id: string; body: string; locator: string | null }[],
  failedUrls: string[],
): PanelSource[] {
  return sources.map((source) => {
    const passage = passages.find((item) => item.source_id === source.id);
    const failed = Boolean(source.url && failedUrls.some((url) => source.url?.startsWith(url) || url.startsWith(source.url ?? " ")));
    const unread = !passage || passage.locator === "not-opened" || passage.body.startsWith(UNREAD);
    return {
      id: source.id,
      title: source.title,
      url: source.url,
      institution: source.institution,
      publishedAt: source.published_at ?? null,
      state: failed ? "failed" : unread ? "found" : "viewed",
      preview: unread ? "This page was found, but its text was not retrieved. A snippet is not treated as the source." : passage.body.slice(0, 700),
    };
  });
}
