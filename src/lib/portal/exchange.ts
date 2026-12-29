import { createHash, randomBytes } from "node:crypto";
import { ADMIN_EMAIL } from "@/lib/constants";
import { createResearchAdminClient } from "@/lib/research/admin";
import { createResearchClient } from "@/lib/research/supabase-server";
import { handoffDecision, handoffExpiry, portalAuthorized, type HandoffRecord } from "./handoff";

const TOPIC = "portal-handoff";

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

type MemoryRow = { id: string; note: string };

function readRecord(note: string, tokenHash: string): HandoffRecord | null {
  try {
    const parsed = JSON.parse(note) as HandoffRecord;
    if (!parsed || parsed.tokenHash !== tokenHash) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function establishResearchSession(websiteUser: { id: string; email?: string | null }) {
  if (!portalAuthorized(websiteUser.email)) {
    return { ok: false as const, message: "This account is not authorized for the Admin Portal." };
  }

  const admin = createResearchAdminClient();
  if (!admin) {
    return {
      ok: false as const,
      message: "Research Desk service role is not configured on this Preview. Set RESEARCH_SUPABASE_SERVICE_ROLE_KEY and redeploy.",
    };
  }

  const listed = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
  const researchUser = listed.data.users.find((user) => portalAuthorized(user.email));
  if (!researchUser) {
    return {
      ok: false as const,
      message: "No Research Desk account exists for the authorized administrator. Sign in to the Research Desk once, then return to the portal.",
    };
  }

  const token = randomBytes(32).toString("hex");
  const tokenHash = hashToken(token);
  const now = new Date();
  const record: HandoffRecord = {
    tokenHash,
    email: ADMIN_EMAIL,
    websiteUserId: websiteUser.id,
    expiresAt: handoffExpiry(now),
    usedAt: null,
  };

  const inserted = await admin.from("editorial_memory").insert({
    owner_id: researchUser.id,
    topic: TOPIC,
    note: JSON.stringify(record),
  }).select("id, note").single();
  if (inserted.error || !inserted.data) {
    return { ok: false as const, message: "Could not create the one-time handoff." };
  }

  const stored = readRecord((inserted.data as MemoryRow).note, tokenHash);
  const decision = handoffDecision(stored, {
    tokenHash,
    email: ADMIN_EMAIL,
    websiteUserId: websiteUser.id,
    now: now.toISOString(),
  });
  if (decision !== "ok" || !stored) {
    return { ok: false as const, message: "The handoff could not be verified." };
  }

  const consumed: HandoffRecord = { ...stored, usedAt: now.toISOString() };
  const marked = await admin.from("editorial_memory").update({ note: JSON.stringify(consumed) }).eq("id", inserted.data.id);
  if (marked.error) {
    return { ok: false as const, message: "The handoff could not be consumed." };
  }

  const replay = await admin.from("editorial_memory").select("note").eq("id", inserted.data.id).single();
  const replayDecision = handoffDecision(readRecord(replay.data?.note ?? "", tokenHash), {
    tokenHash,
    email: ADMIN_EMAIL,
    websiteUserId: websiteUser.id,
    now: now.toISOString(),
  });
  if (replayDecision !== "reused") {
    return { ok: false as const, message: "Handoff replay protection failed." };
  }

  const updatedUser = await admin.auth.admin.updateUserById(researchUser.id, {
    app_metadata: { ...researchUser.app_metadata, portal_admin: true },
  });
  if (updatedUser.error) {
    return { ok: false as const, message: "Could not authorize the Research Desk administrator." };
  }

  const link = await admin.auth.admin.generateLink({ type: "magiclink", email: ADMIN_EMAIL });
  const tokenHashFromLink = link.data.properties?.hashed_token;
  if (link.error || !tokenHashFromLink) {
    return { ok: false as const, message: "Could not create the Research Desk session." };
  }

  const research = await createResearchClient();
  // generateLink({ type: "magiclink" }) must be paired with verifyOtp type "magiclink".
  const verified = await research.auth.verifyOtp({ token_hash: tokenHashFromLink, type: "magiclink" });
  if (verified.error || !verified.data.user) {
    return { ok: false as const, message: "The Research Desk session could not be established." };
  }
  if (!portalAuthorized(verified.data.user.email) || verified.data.user.app_metadata?.portal_admin !== true) {
    await research.auth.signOut();
    return { ok: false as const, message: "The Research Desk session failed authorization." };
  }

  return { ok: true as const };
}
