// Each page's head (step 6, lib/page-metadata.ts): its own title and description, the canonical
// address on the bare domain, and link previews. The not-found page stays out of search.
import type { Page } from "@playwright/test";
import { DESKTOP, PAGES, expect, test } from "./support";

const SITE = "https://poessential.com";
// Every title names the app; those of pages people search for also name the game.
const TITLE = /\bPoEssential\b/;

const INDEXED = PAGES.filter((p) => p.status === 200);
const NOT_FOUND = PAGES.find((p) => p.status === 404)!;

/** The head's title, description and every meta property/name, read from the page. */
function readHead(page: Page) {
  return page.evaluate(() => {
    const meta: Record<string, string> = {};
    for (const m of document.head.querySelectorAll("meta[property], meta[name]")) {
      meta[(m.getAttribute("property") ?? m.getAttribute("name"))!] = m.getAttribute("content") ?? "";
    }
    return {
      title: document.title,
      meta,
      canonical: document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.getAttribute("href") ?? null,
    };
  });
}

test("every page has its own title and description, in the site's pattern", async ({ pageAt }) => {
  const page = await pageAt(DESKTOP);
  const titles: string[] = [];
  const descriptions: string[] = [];
  for (const { path } of PAGES) {
    await page.goto(path);
    const head = await readHead(page);
    expect(head.title, `title of ${path}`).toMatch(TITLE);
    if (path !== NOT_FOUND.path) expect(head.title, `title of ${path}`).toMatch(/\bPath of Exile\b/);
    expect(head.meta.description?.length ?? 0, `description of ${path}`).toBeGreaterThanOrEqual(30);
    titles.push(head.title);
    descriptions.push(head.meta.description);
  }
  expect(new Set(titles).size, `titles are all different: ${JSON.stringify(titles)}`).toBe(PAGES.length);
  expect(new Set(descriptions).size, "descriptions are all different").toBe(PAGES.length);
});

for (const { name, path } of INDEXED) {
  test(`${name} has its canonical address on ${SITE} and a large link preview`, async ({ pageAt }) => {
    const page = await pageAt(DESKTOP);
    await page.goto(path);
    const { title, meta, canonical } = await readHead(page);
    const address = `${SITE}${path}`;
    expect(path.endsWith("/"), "the page's own path ends with a slash").toBe(true);

    expect(canonical, "canonical").toBe(address);
    expect(meta.robots ?? "", "not kept out of search").not.toMatch(/noindex/);
    expect(meta["og:url"], "og:url").toBe(address);
    expect(meta["og:title"], "og:title").toBe(title);
    expect(meta["og:description"], "og:description").toBe(meta.description);
    expect(meta["og:image"], "og:image").toMatch(new RegExp(`^${SITE.replace(/[./]/g, "\\$&")}/\\S+$`));
    expect(meta["og:image:width"], "og:image:width").toBe("1200");
    expect(meta["og:image:height"], "og:image:height").toBe("630");
    expect(meta["og:image:alt"]?.trim(), "og:image:alt").toBeTruthy();
    // X shows a large card from twitter:card and takes the title, description and picture from the
    // og: tags above, so no twitter:title, description or image is needed.
    expect(meta["twitter:card"], "twitter:card").toBe("summary_large_image");
  });
}

test("the not-found page is kept out of search and has no canonical address or preview address", async ({
  pageAt,
}) => {
  const page = await pageAt(DESKTOP);
  await page.goto(NOT_FOUND.path);
  const { meta, canonical } = await readHead(page);
  expect(meta.robots, "robots").toMatch(/noindex/);
  expect(canonical, "canonical").toBeNull();
  expect(meta["og:url"], "og:url").toBeUndefined();
});
