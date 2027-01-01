import { NextRequest } from "next/server";
import { renderShareImage } from "@/lib/share-image";

const SUPABASE_STORAGE_ORIGIN = "https://uhkmgirkogzmnkkidcgm.supabase.co";
const PUBLIC_STORAGE_PATH = "/storage/v1/object/public/";

/**
 * Proxies public article media for social previews.
 *
 * Supabase Storage returns `x-robots-tag: none` on public objects, which
 * causes WhatsApp / Facebook / LinkedIn / X to refuse the image in link
 * previews. Serving the same bytes from josephmmwa.com avoids that header.
 *
 * Not under /api so robots.txt Disallow: /api does not block crawlers.
 */
export async function GET(request: NextRequest) {
  const raw = request.nextUrl.searchParams.get("u");
  if (!raw) {
    return new Response("Missing image URL", { status: 400 });
  }

  let target: URL;
  try {
    target = new URL(raw);
  } catch {
    return new Response("Invalid URL", { status: 400 });
  }

  if (target.origin !== SUPABASE_STORAGE_ORIGIN) {
    return new Response("Host not allowed", { status: 403 });
  }

  if (!target.pathname.startsWith(PUBLIC_STORAGE_PATH)) {
    return new Response("Path not allowed", { status: 403 });
  }

  return renderShareImage(target.toString());
}
