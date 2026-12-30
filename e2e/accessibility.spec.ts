import AxeBuilder from "@axe-core/playwright";
import {
  DESKTOP, PAGES, PHONE, contrastProblems, expect, paintedContrast, settle, sizeName, test,
} from "./support";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

for (const { name, path } of PAGES) {
  for (const screen of [DESKTOP, PHONE]) {
    test(`axe finds no accessibility problems on ${name} at ${sizeName(screen)}`, async ({
      pageAt,
    }) => {
      const page = await pageAt(screen, { reducedMotion: "reduce" });
      await page.goto(path);
      await settle(page);
      // The home page's tools can be chosen once its scripts run.
      if (path === "/") await expect(page.getByRole("tab").first()).toBeEnabled();
      // axe skips what is folded away.
      for (const summary of await page.locator("summary").all()) await summary.click();
      const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      const found = violations.map(
        (v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(" ")).join("; ")})`,
      );
      expect(found).toEqual([]);
    });

    // axe leaves text over the warm light unchecked ("incomplete"), so contrast has its own test.
    test(`all text on ${name} at ${sizeName(screen)} meets WCAG AA contrast, also over the warm light`, async ({
      pageAt,
    }) => {
      const page = await pageAt(screen, { reducedMotion: "reduce" });
      await page.goto(path);
      await settle(page);
      for (const summary of await page.locator("summary").all()) await summary.click();
      expect(await page.evaluate(contrastProblems)).toEqual([]);
    });
  }
}

// The contrast test above works from colours in the CSS, so it cannot see a shadow painted over
// text. This one measures the words near the panels and the clip as painted.
for (const [screen, path, words] of [
  [DESKTOP, "/", "[role='tab'] b, [role='tab'] > span, [class*='pause'] > span"],
  [{ width: 1920, height: 960 }, "/", "[role='tab'] b, [role='tab'] > span, [class*='pause'] > span"],
  [DESKTOP, "/features/", "figcaption > span"],
] as const) {
  test(`at ${sizeName(screen)} no picture's shadow falls over the words around it on ${path}`, async ({ pageAt }) => {
    const page = await pageAt(screen, { reducedMotion: path === "/" ? "no-preference" : "reduce" });
    await page.goto(path);
    await settle(page);
    // Pausing keeps the picture, and with it the names, as they are while they are measured.
    if (path === "/") await page.getByRole("button", { name: "Pause the pictures" }).click();
    await page.mouse.move(2, 2);
    const found = await page.locator(words).filter({ visible: true }).all();
    expect(found.length, `words measured on ${path}`).toBeGreaterThan(0);
    for (const [i, ratio] of (await paintedContrast(page, found)).entries()) {
      expect.soft(ratio, (await found[i].innerText()).slice(0, 40)).toBeGreaterThanOrEqual(4.5);
    }
  });
}
