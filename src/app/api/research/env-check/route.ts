import { authorizeResearchApi } from "@/lib/research/guard";

/**
 * Former public diagnostic. It no longer reports environment names, key
 * shapes, project refs or service-role status. An authorized administrator
 * receives only an acknowledgement.
 */
export async function GET() {
  const auth = await authorizeResearchApi();
  if (!auth.ok) return auth.response;
  return Response.json({ ok: true });
}