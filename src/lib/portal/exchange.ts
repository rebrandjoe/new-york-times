import { ADMIN_EMAIL } from "@/lib/constants";
import { createResearchAdminClient } from "@/lib/research/admin";
import { createResearchClient } from "@/lib/research/supabase-server";
import { portalAuthorized } from "./handoff";
import { inspectResearchServiceEnv, researchServiceMessage, serviceAuthFailureMessage } from "./service-env";

type AuthUser = {
  id: string;
  email?: string;
  app_metadata?: Record<string, unknown>;
};

/**
 * Establish the Research Desk session for the already signed-in website administrator.
 * Uses the Auth admin API only. It does not write a handoff row: the service role
 * has no permission to write Research Desk tables.
 */
export async function establishResearchSession(websiteUser: { id: string; email?: string | null }) {
  if (!portalAuthorized(websiteUser.email)) {
    return { ok: false as const, message: "This account is not authorized for the Admin Portal." };
  }

  const config = inspectResearchServiceEnv(process.env);
  if (!config.ok) {
    return { ok: false as const, message: researchServiceMessage(config.code) };
  }

  const admin = createResearchAdminClient();
  if (!admin) {
    return { ok: false as const, message: researchServiceMessage("absent") };
  }

  let researchUser: AuthUser;
  try {
    researchUser = await findOrCreateAdministrator(admin);
  } catch (error) {
    return { ok: false as const, message: serviceAuthFailureMessage(error as { message?: string; status?: number }) };
  }

  if (researchUser.app_metadata?.portal_admin !== true) {
    const updated = await admin.auth.admin.updateUserById(researchUser.id, {
      app_metadata: { ...researchUser.app_metadata, portal_admin: true },
    });
    if (updated.error || updated.data.user?.app_metadata?.portal_admin !== true) {
      return { ok: false as const, message: "Could not authorize the Research Desk administrator." };
    }
  }

  const link = await admin.auth.admin.generateLink({ type: "magiclink", email: ADMIN_EMAIL });
  const tokenHash = link.data.properties?.hashed_token;
  if (link.error || !tokenHash) {
    return {
      ok: false as const,
      message: link.error ? serviceAuthFailureMessage(link.error) : "Could not create the Research Desk session.",
    };
  }

  const research = await createResearchClient();
  const verified = await research.auth.verifyOtp({ token_hash: tokenHash, type: "magiclink" });
  if (verified.error || !verified.data.user) {
    const replayed = verified.error && /expired|already|invalid|used/i.test(verified.error.message);
    return {
      ok: false as const,
      message: replayed
        ? "The Research Desk handoff had already been used or had expired."
        : "The Research Desk session could not be established.",
    };
  }

  const {
    data: { user },
  } = await research.auth.getUser();
  if (!user || !portalAuthorized(user.email) || user.app_metadata?.portal_admin !== true) {
    await research.auth.signOut();
    return { ok: false as const, message: "The Research Desk session failed authorization." };
  }

  return { ok: true as const };
}

async function findOrCreateAdministrator(admin: NonNullable<ReturnType<typeof createResearchAdminClient>>) {
  const listed = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
  if (listed.error) throw listed.error;
  const existing = listed.data.users.find((user) => portalAuthorized(user.email));
  if (existing?.email) return existing as AuthUser;

  const created = await admin.auth.admin.createUser({
    email: ADMIN_EMAIL,
    email_confirm: true,
    app_metadata: { portal_admin: true },
  });
  if (created.error || !created.data.user?.email) throw created.error ?? new Error("The Research Desk administrator could not be created.");
  return created.data.user as AuthUser;
}
