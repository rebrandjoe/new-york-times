import { storageTargetFromPath, renderShareImage } from "@/lib/share-image";

/** Clean share URL: /share-image/article-media/images/file.jpg */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  const target = storageTargetFromPath(path.join("/"));
  if (!target) {
    return new Response("Path not allowed", { status: 403 });
  }
  return renderShareImage(target);
}
