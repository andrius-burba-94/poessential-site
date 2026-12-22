// Wider text spacing (WCAG 1.4.12): with the spacing the standard names, no words may leave the page.
// Chromium only.
import { PAGES, expect, measureSideways, settle, sizeName, test } from "./support";

const SPACING = `
  * { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }
  p { margin-bottom: 2em !important; }`;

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
      await page.evaluate((css) => {
        // Not a <style> tag: the site's own policy refuses one.
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(css);
        document.adoptedStyleSheets.push(sheet);
        for (const d of document.querySelectorAll("details")) d.open = true;
      }, SPACING);
      expect((await page.evaluate(measureSideways)).outside).toEqual([]);
    });
  }
}
