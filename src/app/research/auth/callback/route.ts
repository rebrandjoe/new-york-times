import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { ADMIN_EMAIL } from "@/lib/constants";
import {
  handoffDecision,
  researchPortalAuthorized,
  type HandoffRecord,
} from "@/lib/portal/handoff";
import { createResearchAdminClient } from "@/lib/research/admin";
import { researchDestination } from "@/lib/research/destination";
import { createResearchClient } from "@/lib/research/supabase-server";

const TOPIC = "portal-handoff";

type MemoryRow = { id: string; note: string };

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function readRecord(note: string, tokenHash: string): HandoffRecord | null {
  try {
    const parsed = JSON.parse(note) as HandoffRecord;
    if (!parsed || parsed.tokenHash !== tokenHash) return null;
    return parsed;
  } catch {
    return null;
  }
}

function redirectToSignIn(request: NextRequest) {
  const response = NextResponse.redirect(
    new URL("/research/sign-in?redirectTo=%2Fresearch", request.nextUrl.origin),
    303
  );
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}

/**
 * Completes the one-time handoff on the Research Desk origin. The magic-link
 * token is short-lived, single-use, and additionally guarded by the 60-second
 * handoff record created by the authenticated website Admin Portal action.
 */
export async function GET(request: NextRequest) {
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const type = request.nextUrl.searchParams.get("type");

  if (!tokenHash || type !== "email") return redirectToSignIn(request);

  const admin = createResearchAdminClient();
  if (!admin) return redirectToSignIn(request);

  const listed = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
  if (listed.error) return redirectToSignIn(request);

  const researchUser = listed.data.users.find(
    (user) => (user.email ?? "").trim().toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );
  if (!researchUser) return redirectToSignIn(request);

  const expectedHash = hashToken(tokenHash);
  const rows = await admin
    .from("editorial_memory")
    .select("id, note")
    .eq("owner_id", researchUser.id)
    .eq("topic", TOPIC)
    .limit(50);

  if (rows.error || !rows.data) return redirectToSignIn(request);

  const match = (rows.data as MemoryRow[])
    .map((row) => ({ row, record: readRecord(row.note, expectedHash) }))
    .find(({ record }) => record !== null);

  if (!match?.record) return redirectToSignIn(request);

  const now = new Date().toISOString();
  const decision = handoffDecision(match.record, {
    tokenHash: expectedHash,
    email: ADMIN_EMAIL,
    websiteUserId: match.record.websiteUserId,
    now,
  });
  if (decision !== "ok") return redirectToSignIn(request);

  // Compare-and-swap prevents two simultaneous callback requests from consuming
  // the same handoff record.
  const consumed: HandoffRecord = { ...match.record, usedAt: now };
  const marked = await admin
    .from("editorial_memory")
    .update({ note: JSON.stringify(consumed) })
    .eq("id", match.row.id)
    .eq("note", match.row.note)
    .select("id")
    .maybeSingle();

  if (marked.error || !marked.data) return redirectToSignIn(request);

  const research = await createResearchClient({ persistCookies: true });
  const verified = await research.auth.verifyOtp({
    token_hash: tokenHash,
    type: "email",
  });

  if (
    verified.error ||
    !verified.data.user ||
    verified.data.user.id !== researchUser.id ||
    !researchPortalAuthorized(verified.data.user)
  ) {
    await research.auth.signOut();
    return redirectToSignIn(request);
  }

  const destination = researchDestination(request.nextUrl.searchParams.get("next"));
  const response = NextResponse.redirect(
    new URL(destination, request.nextUrl.origin),
    303
  );
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
