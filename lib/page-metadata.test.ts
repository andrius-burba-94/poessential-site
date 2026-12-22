import { test } from "node:test";
import assert from "node:assert/strict";
import { pageMetadata } from "./page-metadata.ts";

test("pageMetadata uses the same words for the page and link previews", () => {
  const m = pageMetadata("Features · PoEssential", "What it does.", "/features/");
  assert.equal(m.title, "Features · PoEssential");
  assert.equal(m.description, "What it does.");
  assert.equal(m.alternates?.canonical, "/features/");
  const og = m.openGraph as Record<string, unknown>;
  assert.equal(og.title, "Features · PoEssential");
  assert.equal(og.description, "What it does.");
  assert.equal(og.url, "/features/");
  assert.equal(og.type, "website");
  // X falls back to the Open Graph tags; it only needs the large-picture card.
  assert.deepEqual(m.twitter, { card: "summary_large_image" });
});

test("pageMetadata gives every page the 1200x630 preview picture with a description", () => {
  const og = pageMetadata("A", "B", "/").openGraph as { images: { url: string; width: number; height: number; alt: string }[] };
  assert.equal(og.images.length, 1);
  assert.equal(og.images[0].url, "/og.png");
  assert.equal(og.images[0].width, 1200);
  assert.equal(og.images[0].height, 630);
  assert.ok(og.images[0].alt.length > 20);
});
