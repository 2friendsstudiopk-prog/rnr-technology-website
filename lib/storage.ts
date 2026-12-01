import { MarketplaceError } from "@/lib/data/marketplace";
import { getFiles } from "@/lib/db";

const MAX_FILE_BYTES = 4 * 1024 * 1024;
const MAX_FILES = 5;

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

/**
 * Server actions receive uploaded files in FormData. Duck-typing keeps this working
 * across the Node dev runtime and the Workers runtime without importing File.
 */
export function imageFilesFrom(formData: FormData): File[] {
  return formData.getAll("images").filter((entry): entry is File => {
    return (
      typeof entry === "object" &&
      entry !== null &&
      typeof (entry as File).arrayBuffer === "function" &&
      typeof (entry as File).name === "string" &&
      (entry as File).size > 0
    );
  });
}

export async function storeListingImages(
  files: File[],
  vendorId: number,
): Promise<{ url: string; alt: string }[]> {
  if (files.length === 0) return [];
  if (files.length > MAX_FILES) {
    throw new MarketplaceError(`Attach at most ${MAX_FILES} images per listing.`, "images");
  }

  const bucket = await getFiles();
  if (!bucket) {
    throw new MarketplaceError(
      "Image storage is unavailable in this environment. Save the listing without images and add them later.",
      "images",
    );
  }

  const stored: { url: string; alt: string }[] = [];
  for (const file of files) {
    const extension = EXTENSIONS[file.type];
    if (!extension) {
      throw new MarketplaceError("Images must be JPEG, PNG, WebP or AVIF.", "images");
    }
    if (file.size > MAX_FILE_BYTES) {
      throw new MarketplaceError("Each image must be 4 MB or smaller.", "images");
    }

    const key = `vendor/${vendorId}/${crypto.randomUUID()}.${extension}`;
    await bucket.put(key, await file.arrayBuffer(), {
      httpMetadata: {
        contentType: file.type,
        cacheControl: "public, max-age=31536000, immutable",
      },
      customMetadata: { owner: String(vendorId) },
    });
    stored.push({
      url: `/media/${key}`,
      alt: file.name.replace(/\.[^.]+$/, "").slice(0, 120),
    });
  }

  return stored;
}

/** Best-effort cleanup for uploads that are no longer referenced by a listing. */
export async function deleteStoredImages(urls: string[]): Promise<void> {
  const bucket = await getFiles();
  if (!bucket || urls.length === 0) return;
  const keys = urls
    .filter((url) => url.startsWith("/media/"))
    .map((url) => url.slice("/media/".length))
    .filter((key) => key.startsWith("vendor/"));
  if (keys.length === 0) return;
  await bucket.delete(keys);
}
