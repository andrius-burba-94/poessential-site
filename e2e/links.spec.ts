import { DESKTOP, PAGES, expect, test } from "./support";

// Pages linked to but not built yet. Features is step 5 and Download is step 4 of docs/PLAN.md:
// in the pull request that builds each, remove it from this list and add it to the url list in
// lighthouserc.json. The test fails as soon as a listed page exists, as a reminder.
const NOT_BUILT_YET = new Set(["/features/"]);

// The only other site the pages may link to: the app's own GitHub repository.
const APP_REPO = "https://github.com/andrius-burba-94/PoEssential";

// The one email address the site shows (decision 43).
const CONTACT = "mailto:contact@poessential.com";

const FILES = ["PoEssential-Setup.exe", "PoEssential-x86_64.AppImage"];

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
      if (url.protocol === "mailto:") {
        expect(href, "the only email link is the contact address").toBe(CONTACT);
        continue;
      }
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

test("the download buttons link to the release files for the version shown on the page", async ({
  pageAt,
}) => {
  const page = await pageAt(DESKTOP);
  await page.goto("/");
  // The browser job does not build, so the version comes from the page's own fine print.
  const fine = await page.getByText(/Version \d+\.\d+\.\d+,/).innerText();
  const version = /Version (\d+\.\d+\.\d+),/.exec(fine)?.[1];
  expect(version, "the page shows a version").toBeTruthy();
  const DOWNLOADS = FILES.map((file) => `${APP_REPO}/releases/download/v${version}/${file}`);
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
