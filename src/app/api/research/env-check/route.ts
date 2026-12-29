import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { inspectResearchServiceEnv } from "@/lib/portal/service-env";
import { readResearchPublicConfig } from "@/lib/research/runtime-env";

function keyShape(value: string | undefined) {
  if (!value) return "absent";
  if (value.startsWith("sb_publishable_")) return "publishable";
  if (value.startsWith("sb_secret_") || value.startsWith("sb_service_")) return "secret";
  if (value.startsWith("eyJ")) return "jwt";
  return "opaque";
}

/** Preview-only diagnostic. Booleans, shapes and a live admin probe. Never values. */
export async function GET() {
  if (process.env.VERCEL_ENV === "production") {
    return NextResponse.json({ ok: false, env: "production" }, { status: 404 });
  }

  const env = process.env;
  const publicConfig = readResearchPublicConfig(env);
  const service = inspectResearchServiceEnv(env);
  const serviceKey = env.RESEARCH_SUPABASE_SERVICE_ROLE_KEY?.trim();

  let adminProbe: { ok: boolean; status?: number; reason: string } = {
    ok: false,
    reason: "not-attempted",
  };
  if (publicConfig.ok && service.ok && serviceKey) {
    try {
      const admin = createClient(publicConfig.url, serviceKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      const listed = await admin.auth.admin.listUsers({ page: 1, perPage: 1 });
      adminProbe = listed.error
        ? { ok: false, status: listed.error.status, reason: "rejected" }
        : { ok: true, reason: "accepted" };
    } catch {
      adminProbe = { ok: false, reason: "request-failed" };
    }
  } else if (!publicConfig.ok) {
    adminProbe = { ok: false, reason: publicConfig.code };
  } else if (!service.ok) {
    adminProbe = { ok: false, reason: service.code };
  }

  return NextResponse.json({
    env: env.VERCEL_ENV ?? "unknown",
    publicConfig: publicConfig.ok ? "ok" : publicConfig.code,
    projectRef: publicConfig.ok ? publicConfig.projectRef : null,
    publishableShape: keyShape(
      env.RESEARCH_SUPABASE_PUBLISHABLE_KEY?.trim() ?? env.NEXT_PUBLIC_RESEARCH_SUPABASE_PUBLISHABLE_KEY?.trim()
    ),
    serviceRole: service.ok ? "ok" : service.code,
    serviceRoleShape: keyShape(serviceKey),
    liveServiceRolePresent: Boolean(env.SUPABASE_SERVICE_ROLE_KEY?.trim()),
    adminProbe,
  });
}