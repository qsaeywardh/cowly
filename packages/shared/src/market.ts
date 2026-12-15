/** Phase 4 market helpers: favorites + product photos (pure, testable). */
export const MAX_PRODUCT_PHOTOS = 6;
const IMAGE_EXTS = new Set(["jpg", "jpeg", "png", "webp", "heic", "heif"]);

/** Toggle a product id in a favorites set; returns a NEW set. */
export function toggleFavoriteId(ids: ReadonlySet<string>, productId: string): Set<string> {
  const next = new Set(ids);
  if (next.has(productId)) next.delete(productId); else next.add(productId);
  return next;
}
export function filterFavorites<T extends { id: string }>(
  products: T[], favoriteIds: ReadonlySet<string>,
): T[] {
  return products.filter((p) => favoriteIds.has(p.id));
}
export function imageExtension(uri: string): string {
  const clean = uri.split("?")[0].split("#")[0];
  const ext = clean.includes(".") ? clean.split(".").pop()!.toLowerCase() : "";
  return IMAGE_EXTS.has(ext) ? ext : "jpg";
}
/** Storage path inside the public product-images bucket. The first folder
 *  MUST be the seller's user id — the storage INSERT policy requires it. */
export function productImagePath(
  userId: string, timestamp: number, index: number, uri: string,
): string {
  if (!userId) throw new Error("userId required");
  return `${userId}/product-${timestamp}-${index}.${imageExtension(uri)}`;
}
export function validateProductPhotos(uris: string[]): string[] {
  const clean = uris.filter((u) => typeof u === "string" && u.trim().length > 0);
  if (clean.length > MAX_PRODUCT_PHOTOS) {
    throw new Error(`الحد الأقصى ${MAX_PRODUCT_PHOTOS} صور للمنتج.`);
  }
  return clean;
}
