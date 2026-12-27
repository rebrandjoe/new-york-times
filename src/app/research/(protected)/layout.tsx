import { ResearchShell } from "@/components/research/ResearchShell";
import { requireResearchUser } from "@/lib/research/guard";

export default async function ProtectedResearchLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireResearchUser();
  return <ResearchShell email={user.email ?? "Signed in"}>{children}</ResearchShell>;
}
