// The files around the pages (step 6): icons, the link-preview picture, robots.txt and the
// sitemap. Plain requests to the built site, so Chromium only (files named *.sweep.spec.ts).
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { DESKTOP, PAGES, expect, test } from "./support";

const SITE = "https://poessential.com";
const LISTED = ["/", "/features/", "/download/"];

/** Width and height of a PNG, from its header. */
function pngSize(body: Buffer) {
  expect(body.subarray(1, 4).toString("latin1"), "a PNG file").toBe("PNG");
  return { width: body.readUInt32BE(16), height: body.readUInt32BE(20) };
}

/** The sizes inside an .ico file, as "48x48" (a stored 0 means 256). */
function icoSizes(body: Buffer) {
  expect(body.readUInt16LE(2), "an icon file").toBe(1);
  return Array.from({ length: body.readUInt16LE(4) }, (_, i) => {
    const w = body[6 + i * 16] || 256;
    const h = body[7 + i * 16] || 256;
    return `${w}x${h}`;
  });
}

test("every icon the pages link to answers with its type and its stated size, and /favicon.ico exists", async ({
  pageAt,
  request,
}) => {
  const page = await pageAt(DESKTOP);
  const icons = new Map<string, { type: string | null; sizes: string | null }>();
  for (const { path } of PAGES) {
    await page.goto(path);
    for (const link of await page.locator('link[rel~="icon"], link[rel="apple-touch-icon"]').all()) {
      icons.set((await link.getAttribute("href"))!, {
        type: await link.getAttribute("type"),
        sizes: await link.getAttribute("sizes"),
      });
    }
  }
  expect([...icons.keys()].some((href) => href.startsWith("/apple-icon")), "an apple touch icon").toBe(true);
  icons.set("/favicon.ico", { type: "image/x-icon", sizes: null }); // browsers ask for it unprompted

  for (const [href, { type, sizes }] of icons) {
    const response = await request.get(href);
    expect(response.status(), `${href} answers`).toBe(200);
    const contentType = response.headers()["content-type"];
    if (type) expect(contentType, `${href} content type`).toBe(type);
    else expect(contentType, `${href} content type`).toMatch(/^image\//);
    const body = await response.body();
    const actual = href.includes(".ico") ? icoSizes(body) : [pngSize(body)].map((s) => `${s.width}x${s.height}`);
    if (sizes) expect(actual, `${href} holds the size it states`).toContain(sizes);
  }
});

// Decision 65. The live server lets browsers keep pictures for a day, so an address must change with
// its picture.
test("every picture's address ends in a code made from the pictures, in the pages and their scripts", () => {
  const out = fileURLToPath(new URL("../out/", import.meta.url));
  const files = (readdirSync(out, { recursive: true }) as string[]).filter((f) => /\.(html|js)$/.test(f));
  const text = files.map((f) => readFileSync(join(out, f), "utf8")).join("\n");
  const versions = [...text.matchAll(/\/images\/[^"'`\s,\\]*?\.webp([^"'`\s,\\]*)/g)].map((m) => m[1]);
  expect(versions.length, "picture addresses found").toBeGreaterThan(50);
  // Worked out again here, the way next.config.ts does.
  const hash = createHash("sha256");
  const pictures = (readdirSync(join(out, "images"), { recursive: true }) as string[]).filter((f) => f.endsWith(".webp"));
  for (const f of pictures.sort()) hash.update(readFileSync(join(out, "images", f)));
  expect([...new Set(versions)]).toEqual([`?${hash.digest("hex").slice(0, 8)}`]);
});

test("the link-preview picture is a 1200x630 PNG on this site", async ({ pageAt, request }) => {
  const page = await pageAt(DESKTOP);
  await page.goto("/");
  const image = await page.locator('meta[property="og:image"]').getAttribute("content");
  // The address is on the live domain; the same path is fetched from the site under test.
  const path = new URL(image!).pathname;
  const response = await request.get(path);
  expect(response.status(), `${path} answers`).toBe(200);
  expect(response.headers()["content-type"]).toBe("image/png");
  expect(pngSize(await response.body())).toEqual({ width: 1200, height: 630 });
});

test("robots.txt lets every crawler in and names the sitemap", async ({ request }) => {
  const response = await request.get("/robots.txt");
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toMatch(/^text\/plain/);
  const lines = (await response.text()).split(/\r?\n/).map((l) => l.trim());
  expect(lines, "a rule for every crawler").toContainEqual(expect.stringMatching(/^User-Agent:\s*\*$/i));
  expect(lines, "nothing is shut off").not.toContainEqual(expect.stringMatching(/^Disallow:\s*\S/i));
  expect(lines, "the sitemap").toContain(`Sitemap: ${SITE}/sitemap.xml`);
});

test("the sitemap lists exactly the home, Features and Download pages on the canonical domain", async ({
  request,
}) => {
  const response = await request.get("/sitemap.xml");
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toMatch(/xml/);
  const urls = [...(await response.text()).matchAll(/<loc>\s*([^<]*?)\s*<\/loc>/g)].map((m) => m[1]);
  expect(urls.sort()).toEqual(LISTED.map((p) => `${SITE}${p}`).sort());
});

test("security.txt gives a private way to report a problem and has not run out", async ({ request }) => {
  const response = await request.get("/.well-known/security.txt");
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toMatch(/^text\/plain/);
  const lines = (await response.text()).split("\n");
  expect(lines.filter((l) => l.startsWith("Contact: https://github.com/")).length).toBeGreaterThan(0);
  expect(lines).toContain(`Canonical: ${SITE}/.well-known/security.txt`);
  const days = (Date.parse(lines.find((l) => l.startsWith("Expires: "))!.slice(9)) - Date.now()) / 86_400_000;
  expect(days, "days until it runs out").toBeGreaterThan(30);
  expect(days, "at most a year ahead (RFC 9116)").toBeLessThanOrEqual(365);
});
