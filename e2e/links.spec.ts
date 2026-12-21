import { readFileSync } from "node:fs";
import { DESKTOP, PAGES, expect, test } from "./support";

// Pages linked to but not built yet. Features is step 5 and Download is step 4 of docs/PLAN.md:
// in the pull request that builds each, remove it from this list and add it to the url list in
// lighthouserc.json. The test fails as soon as a listed page exists, as a reminder.
const NOT_BUILT_YET = new Set(["/features/", "/download/"]);

// The only other site the pages may link to: the app's own GitHub repository.
const APP_REPO = "https://github.com/andrius-burba-94/PoEssential";

const release = JSON.parse(
  readFileSync(new URL("../data/release.fixture.json", import.meta.url), "utf8"),
) as { tag_name: string };
const DOWNLOADS = ["PoEssential-Setup.exe", "PoEssential-x86_64.AppImage"].map(
  (file) => `${APP_REPO}/releases/download/${release.tag_name}/${file}`,
);

for (const { name, path } of PAGES) {
  test(`every link on ${name} resolves, and other links go to the app's repository`, async ({
    pageAt,
    request,
    baseURL,
  }) => {
    const page = await pageAt(DESKTOP);
    await page.goto(path);
    const hrefs = await page
      .locator("a[href]")
      .evaluateAll((links) => links.map((a) => (a as HTMLAnchorElement).href));
    expect(hrefs.length).toBeGreaterThan(0);

    const origin = new URL(baseURL!).origin;
    for (const href of hrefs) {
      const url = new URL(href);
      if (url.origin !== origin) {
        expect(href, `${href} leaves the site for somewhere other than the app's repository`).toMatch(
          new RegExp(`^${APP_REPO.replace(/[./]/g, "\\$&")}(/|$)`),
        );
        continue;
      }
      const response = await request.get(url.pathname);
      if (NOT_BUILT_YET.has(url.pathname)) {
        expect(response.status(), `${url.pathname} now exists: remove it from NOT_BUILT_YET`).toBe(404);
        continue;
      }
      expect(response.status(), `${href} answers`).toBe(200);
      if (url.hash) {
        const id = decodeURIComponent(url.hash.slice(1));
        expect(await response.text(), `${url.pathname} has an element with id "${id}"`).toContain(
          `id="${id}"`,
        );
      }
    }
  });
}

test("the download buttons link to the release files for the tag in the release data", async ({
  pageAt,
}) => {
  const page = await pageAt(DESKTOP);
  await page.goto("/");
  const downloads = await page
    .locator("a[href*='/releases/download/']")
    .evaluateAll((links) => links.map((a) => (a as HTMLAnchorElement).href));
  expect(downloads.sort()).toEqual([...DOWNLOADS].sort());
  await expect(page.getByRole("link", { name: "Download for Windows" })).toHaveAttribute(
    "href",
    DOWNLOADS[0],
  );
  await expect(page.getByRole("link", { name: "Linux AppImage" })).toHaveAttribute(
    "href",
    DOWNLOADS[1],
  );
});

test("every link to another site answers a HEAD request", async ({
  pageAt,
  request,
  baseURL,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "The requests come from the test runner, so one browser is enough.");
  test.setTimeout(90_000);
  const page = await pageAt(DESKTOP);
  const external = new Set<string>();
  for (const { path } of PAGES) {
    await page.goto(path);
    const hrefs = await page
      .locator("a[href]")
      .evaluateAll((links) => links.map((a) => (a as HTMLAnchorElement).href));
    for (const href of hrefs) if (new URL(href).origin !== new URL(baseURL!).origin) external.add(href);
  }
  expect(external.size).toBeGreaterThan(0);

  // HEAD only: the installers are followed through GitHub's redirect but never downloaded.
  for (const url of external) {
    let answer = "no answer";
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const response = await request.head(url, { maxRedirects: 10, timeout: 15_000 });
        answer = String(response.status());
        if (response.ok()) break;
      } catch (error) {
        answer = String(error).split("\n")[0];
      }
    }
    expect.soft(answer, `HEAD ${url}`).toMatch(/^2\d\d$/);
  }
});
