const SUPABASE_STORAGE_ORIGIN = "https://uhkmgirkogzmnkkidcgm.supabase.co";
const PUBLIC_STORAGE_PATH = "/storage/v1/object/public/";
const MEDIA_PROXY_ORIGIN = "https://josephmmwa.com";

export function normalizeMediaUrl(value: string): string {
  try {
    const url = new URL(value);
    if (url.origin !== SUPABASE_STORAGE_ORIGIN || !url.pathname.startsWith(PUBLIC_STORAGE_PATH)) {
      return value;
    }

    return `${MEDIA_PROXY_ORIGIN}${url.pathname}${url.search}${url.hash}`;
  } catch {
    return value;
  }
}
