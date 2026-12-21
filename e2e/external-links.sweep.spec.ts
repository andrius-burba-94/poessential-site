import { DESKTOP, PAGES, expect, test } from "./support";

// Every link to another site (the app's repository and its licence) must answer. The requests
// come from the test runner, not the page, so this runs in one browser: files named
// *.sweep.spec.ts run in Chromium only (see playwright.config.ts).

test("every link to another site answers a HEAD request", async ({
  pageAt,
  request,
  baseURL,
}) => {
  test.setTimeout(90_000);
  const page = await pageAt(DESKTOP);
  const external = new Set<string>();
  for (const { path } of PAGES) {
    await page.goto(path);
    const hrefs = await page
      .locator("a[href]")
      .evaluateAll((links) => links.map((a) => (a as HTMLAnchorElement).href));
    for (const href of hrefs) {
      if (new URL(href).origin === new URL(baseURL!).origin) continue;
      if (href.startsWith("mailto:")) continue; // an address, not a page; links.spec.ts checks it
      // The installer links are left out so test runs never touch the release files (and their
      // download counts). links.spec.ts checks their address; the release data step checks the
      // files exist through the GitHub API at every build.
      if (href.includes("/releases/download/")) continue;
      external.add(href);
    }
  }
  expect(external.size).toBeGreaterThan(0);

  // One repeat per address absorbs a dropped connection; it is not a retry of the test.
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
