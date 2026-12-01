import { getFiles } from "@/lib/db";

export const dynamic = "force-dynamic";

/**
 * Streams product images from R2. Authorised image candidates are rehosted under
 * the `catalog/` prefix so origin URLs are never exposed; the private supplier
 * portal keeps its own `vendor/` uploads.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ key: string[] }> },
) {
  const { key } = await params;
  const path = key.join("/");
  if ((!path.startsWith("vendor/") && !path.startsWith("catalog/")) || path.includes("..")) {
    return new Response("Not found", { status: 404 });
  }

  const bucket = await getFiles();
  if (!bucket) return new Response("Not found", { status: 404 });

  const object = await bucket.get(path);
  if (!object) return new Response("Not found", { status: 404 });

  const headers: Record<string, string> = {
    "content-type": object.httpMetadata?.contentType ?? "application/octet-stream",
    "cache-control": "public, max-age=31536000, immutable",
  };
  if (object.etag) headers.etag = object.etag;

  return new Response(object.body, { headers });
}
