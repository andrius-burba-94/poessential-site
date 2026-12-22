import { DESKTOP, PAGES, expect, test } from "./support";

// The only other sites the pages may link to: the app's own GitHub repository, and the one page
// with Grinding Gear Games' rules for tools.
const APP_REPO = "https://github.com/andrius-burba-94/PoEssential";
const GGG_RULES = "https://www.pathofexile.com/developer/docs#policy";

// The one email address the site shows (decision 43), and the phone button's empty email with the
// site's address in it, for browsers without scripts.
const MAIL = [
  "mailto:contact@poessential.com",
  "mailto:?subject=PoEssential&body=https%3A%2F%2Fpoessential.com%2F",
];

const FILES = ["PoEssential-Setup.exe", "PoEssential-x86_64.AppImage"];

for (const { name, path } of PAGES) {
  test(`every link on ${name} resolves, and other links go where they may`, async ({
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
        expect(MAIL, "email links the site may have").toContain(href);
        continue;
      }
      if (href === GGG_RULES) continue;
      if (url.origin !== origin) {
        expect(href, `${href} leaves the site for somewhere other than the app's repository`).toMatch(
          new RegExp(`^${APP_REPO.replace(/[./]/g, "\\$&")}(/|$)`),
        );
        continue;
      }
      const response = await request.get(url.pathname);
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
  const fine = await page.getByText(/Version \d+\.\d+\.\d+,/).filter({ visible: true }).innerText();
  const version = /Version (\d+\.\d+\.\d+),/.exec(fine)?.[1];
  expect(version, "the page shows a version").toBeTruthy();
  const DOWNLOADS = FILES.map((file) => `${APP_REPO}/releases/download/v${version}/${file}`);
  const downloads = await page
    .locator("a[href*='/releases/download/']")
    .evaluateAll((links) => links.map((a) => (a as HTMLAnchorElement).href));
  expect([...new Set(downloads)].sort()).toEqual([...DOWNLOADS].sort());
  await expect(page.getByRole("link", { name: "Download for Windows" })).toHaveAttribute(
    "href",
    DOWNLOADS[0],
  );
  await expect(page.getByRole("link", { name: "Download for Linux" })).toHaveAttribute(
    "href",
    DOWNLOADS[1],
  );
});
