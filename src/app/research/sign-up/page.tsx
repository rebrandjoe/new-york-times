import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ResearchAuthScreen } from "@/components/research/ResearchAuthScreen";
import { researchDestination } from "@/lib/research/destination";
import { createResearchClient } from "@/lib/research/supabase-server";

export const metadata: Metadata = {
  title: "Research Desk account",
  robots: { index: false, follow: false },
};

type Props = { searchParams: Promise<{ redirectTo?: string }> };

export default async function ResearchSignUpPage({ searchParams }: Props) {
  const params = await searchParams;
  const destination = researchDestination(params.redirectTo);
  const supabase = await createResearchClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) redirect(destination);

  return <ResearchAuthScreen mode="sign-up" redirectTo={params.redirectTo ?? ""} />;
}
