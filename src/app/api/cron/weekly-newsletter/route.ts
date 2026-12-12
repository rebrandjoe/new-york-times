import { NextResponse, type NextRequest } from "next/server";
import { isAutoSendEnabled, sendWeeklyBriefing } from "@/lib/newsletter/weekly-send";

/**
 * Sunday 15:00 UTC = Sunday 18:00 Africa/Nairobi.
 * Guarded by CRON_SECRET (same as subscription-sweep).
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");
  if (!secret || authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const auto = await isAutoSendEnabled();
  if (!auto) {
    return NextResponse.json({ ok: true, skipped: "auto_send_disabled" });
  }

  const result = await sendWeeklyBriefing({ triggeredBy: "cron" });
  return NextResponse.json(result);
}
