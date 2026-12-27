import { requireResearchUser } from "@/lib/research/guard";

export default async function ProtectedResearchLayout({ children }: { children: React.ReactNode }) {
  await requireResearchUser();
  return children;
}
