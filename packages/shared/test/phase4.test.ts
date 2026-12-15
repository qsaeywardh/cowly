import { test } from "node:test";
import assert from "node:assert/strict";
import {
  toggleFavoriteId, filterFavorites, imageExtension, productImagePath,
  validateProductPhotos, MAX_PRODUCT_PHOTOS,
} from "../src/market.ts";

test("favorite toggle adds then removes without mutating the original", () => {
  const start = new Set<string>(["a"]);
  const added = toggleFavoriteId(start, "b");
  assert.deepEqual([...added].sort(), ["a", "b"]);
  assert.deepEqual([...start], ["a"]);
  assert.deepEqual([...toggleFavoriteId(added, "a")], ["b"]);
});
test("filterFavorites keeps only favorited products, order preserved", () => {
  const products = [{ id: "1" }, { id: "2" }, { id: "3" }];
  assert.deepEqual(filterFavorites(products, new Set(["3", "1"])).map((p) => p.id), ["1", "3"]);
  assert.deepEqual(filterFavorites(products, new Set()), []);
});
test("product image paths are seller-folder prefixed with safe extension", () => {
  assert.equal(productImagePath("user-1", 123, 0, "file:///tmp/Photo.PNG?x=1"),
    "user-1/product-123-0.png");
  assert.equal(productImagePath("user-1", 123, 2, "file:///tmp/noext"),
    "user-1/product-123-2.jpg");
  assert.equal(imageExtension("a/b/c.webp"), "webp");
  assert.equal(imageExtension("a/b/c.exe"), "jpg");
  assert.throws(() => productImagePath("", 1, 0, "x.jpg"));
});
test("product photos are capped and blank uris dropped", () => {
  assert.deepEqual(validateProductPhotos([" a.jpg ", "", "  "]), [" a.jpg "]);
  assert.throws(() => validateProductPhotos(
    Array.from({ length: MAX_PRODUCT_PHOTOS + 1 }, (_, i) => `${i}.jpg`)));
});
