const SUPABASE_STORAGE_ORIGIN = "https://uhkmgirkogzmnkkidcgm.supabase.co";
const PUBLIC_STORAGE_PATH = "/storage/v1/object/public/";

export function storageTargetFromPath(path: string): string | null {
  const clean = path.replace(/^\/+/, "").replace(/\/+/g, "/");
  if (!clean || clean.includes("..") || clean.includes("\\")) return null;
  if (!/^[a-zA-Z0-9._~%\/-]+$/.test(clean)) return null;
  return `${SUPABASE_STORAGE_ORIGIN}${PUBLIC_STORAGE_PATH}${clean}`;
}

export async function renderShareImage(target: string): Promise<Response> {
  let upstream: Response;
  try {
    upstream = await fetch(target, {
      headers: { Accept: "image/*,*/*" },
      next: { revalidate: 86400 },
    });
  } catch (err) {
    console.error("[share-image] proxy failed", err);
    return new Response("Proxy error", { status: 502 });
  }

  if (!upstream.ok) {
    return new Response("Upstream image error", { status: 502 });
  }

  const contentType = upstream.headers.get("content-type") || "image/jpeg";
  if (!contentType.startsWith("image/")) {
    return new Response("Not an image", { status: 400 });
  }

  const input = Buffer.from(await upstream.arrayBuffer());

  try {
    const sharp = (await import("sharp")).default;
    const jpeg = await sharp(input)
      .rotate()
      .resize(1200, 630, {
        fit: "cover",
        position: "attention",
        background: "#0A0A0A",
      })
      .jpeg({ quality: 74, mozjpeg: true })
      .toBuffer();

    return new Response(jpeg, {
      status: 200,
      headers: {
        "Content-Type": "image/jpeg",
        "Content-Length": String(jpeg.length),
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
        "X-Robots-Tag": "all",
      },
    });
  } catch (err) {
    console.warn("[share-image] optimize failed, serving original", err);
    return new Response(input, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
        "X-Robots-Tag": "all",
      },
    });
  }
}
