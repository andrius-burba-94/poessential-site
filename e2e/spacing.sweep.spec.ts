// Wider text spacing (WCAG 1.4.12): with the spacing the standard names, no words may leave the page.
// Chromium only.
import type { Page } from "@playwright/test";
import { PAGES, expect, measureSideways, settle, sizeName, test } from "./support";

const SPACING = `
  * { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }
  p { margin-bottom: 2em !important; }`;

const space = (page: Page) =>
  page.evaluate((css) => {
    // Not a <style> tag: the site's own policy refuses one.
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
    document.adoptedStyleSheets.push(sheet);
    for (const d of document.querySelectorAll("details")) d.open = true;
  }, SPACING);

for (const { name, path } of PAGES) {
  for (const screen of [
    { width: 320, height: 640, mobile: true },
    { width: 390, height: 844, mobile: true },
    { width: 1280, height: 720 },
  ]) {
    test(`at ${sizeName(screen)} ${name} keeps every word on the page with wider text spacing`, async ({ pageAt }) => {
      const page = await pageAt(screen, { reducedMotion: "reduce" });
      await page.goto(path);
      await settle(page);
      await space(page);
      expect((await page.evaluate(measureSideways)).outside).toEqual([]);
    });
  }
}

for (const width of [901, 1000, 1101]) {
  test(`at ${width}x700 each tool's name and text on the home page stay in their own column with wider text spacing`, async ({
    pageAt,
  }) => {
    const page = await pageAt({ width, height: 700 }, { reducedMotion: "reduce" });
    await page.goto("/");
    await settle(page);
    await space(page);
    const outside = await page.getByRole("tab").evaluateAll((tabs) =>
      tabs.flatMap((tab) => {
        const words = document.createRange();
        words.selectNodeContents(tab);
        const over = Math.max(...[...words.getClientRects()].map((r) => r.right)) - tab.getBoundingClientRect().right;
        return over > 0.5 ? [`${tab.textContent} by ${over.toFixed(1)}px`] : [];
      }),
    );
    expect(outside).toEqual([]);
  });
}
