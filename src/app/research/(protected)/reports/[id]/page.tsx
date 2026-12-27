import { notFound, redirect } from "next/navigation";
import { requireResearchUser } from "@/lib/research/guard";
import { isResearchSessionId } from "@/lib/research/session-id";

type Props = { params: Promise<{ id: string }> };

export default async function ReportPage({ params }: Props) {
  const { id } = await params;
  if (!isResearchSessionId(id)) notFound();
  const { supabase } = await requireResearchUser();
  const { data: report } = await supabase.from("research_reports").select("session_id").eq("id", id).maybeSingle();
  if (!report) notFound();
  redirect(`/research?session=${report.session_id}`);
}
