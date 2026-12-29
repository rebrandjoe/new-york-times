import { createHash } from "node:crypto";
import { ADMIN_EMAIL } from "@/lib/constants";
import { createResearchAdminClient } from "@/lib/research/admin";
import { handoffExpiry, portalAuthorized, type HandoffRecord } from "./handoff";

const TOPIC = "portal-handoff";

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function establishResearchSession(websiteUser: { id: string; email?: string | null }) {
  if (!portalAuthorized(websiteUser.email)) {
    return { ok: false as const, message: "This account is not authorized for the Admin Portal." };
  }

  const admin = createResearchAdminClient();
  if (!admin) {
    return {
      ok: false as const,
      message: "Research Desk service role is not configured for this environment. Set RESEARCH_SUPABASE_SERVICE_ROLE_KEY and redeploy.",
    };
  }

  const listed = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
  if (listed.error) {
    return { ok: false as const, message: "Could not verify the Research Desk administrator account." };
  }

  const researchUser = listed.data.users.find((user) => portalAuthorized(user.email));
  if (!researchUser) {
    return {
      ok: false as const,
      message: "No Research Desk account exists for the authorized administrator. Sign in to the Research Desk once, then return to the portal.",
    };
  }

  const updated = await admin.auth.admin.updateUserById(researchUser.id, {
    app_metadata: { ...(researchUser.app_metadata ?? {}), portal_admin: true },
  });
  if (updated.error) {
    return { ok: false as const, message: "Could not confirm Research Desk administrator access." };
  }

  const link = await admin.auth.admin.generateLink({
    type: "magiclink",
    email: researchUser.email ?? ADMIN_EMAIL,
  });
  const tokenHash = link.data.properties?.hashed_token;
  if (link.error || !tokenHash) {
    return { ok: false as const, message: "Could not create the one-time Research Desk sign-in." };
  }

  const now = new Date();
  const record: HandoffRecord = {
    tokenHash: hashToken(tokenHash),
    email: ADMIN_EMAIL,
    websiteUserId: websiteUser.id,
    expiresAt: handoffExpiry(now),
    usedAt: null,
  };

  const inserted = await admin.from("editorial_memory").insert({
    owner_id: researchUser.id,
    topic: TOPIC,
    note: JSON.stringify(record),
  }).select("id").single();

  // The token is the credential. A missing handoff row must not block mobile,
  // where the Research Desk origin completes the session itself.
  if (inserted.error) {
    return { ok: true as const, tokenHash };
  }

  return { ok: true as const, tokenHash };
}
