import { ResearchWorkspace } from "@/components/research/ResearchWorkspace";
import { loadWorkspace } from "@/lib/research/workspace";

export const metadata = {
  robots: { index: false, follow: false },
  title: "Research | Research Desk",
};

type Props = { searchParams: Promise<{ session?: string }> };

export default async function ResearchDeskPage({ searchParams }: Props) {
  const params = await searchParams;
  const workspace = await loadWorkspace(params.session);
  return <ResearchWorkspace key={workspace.id || "blank"} initial={workspace} />;
}
