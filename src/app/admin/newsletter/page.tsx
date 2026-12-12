import { requireAdmin } from "@/lib/cms/admin-guard";
import { getWeeklyPreview } from "@/lib/newsletter/weekly-send";
import { createServiceClient, isServiceRoleConfigured } from "@/lib/supabase/service";
import { NewsletterAdminClient } from "./NewsletterAdminClient";

export default async function AdminNewsletterPage() {
  await requireAdmin();
  const preview = await getWeeklyPreview();

  let recentEditions: {
    week_key: string;
    status: string;
    recipient_count: number;
    success_count: number;
    failure_count: number;
    sent_at: string | null;
    article_ids: string[];
  }[] = [];

  if (isServiceRoleConfigured()) {
    const supabase = createServiceClient();
    const { data } = await supabase
      .from("newsletter_editions")
      .select("week_key, status, recipient_count, success_count, failure_count, sent_at, article_ids")
      .order("created_at", { ascending: false })
      .limit(8);
    recentEditions = data ?? [];
  }

  return (
    <div>
      <h1 className="font-serif text-3xl font-extrabold text-white">Newsletter</h1>
      <p className="mt-2 max-w-2xl text-sm text-gray-secondary-light">
        Weekly MMWA Briefing — scheduled every Sunday at 18:00 East Africa Time. Uses Resend and
        confirmed subscribers only.
      </p>

      <NewsletterAdminClient preview={preview} recentEditions={recentEditions} />
    </div>
  );
}
