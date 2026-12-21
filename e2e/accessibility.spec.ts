import AxeBuilder from "@axe-core/playwright";
import { DESKTOP, PAGES, PHONE, expect, settle, sizeName, test } from "./support";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

for (const { name, path } of PAGES) {
  for (const screen of [DESKTOP, PHONE]) {
    test(`axe finds no accessibility problems on ${name} at ${sizeName(screen)}`, async ({
      pageAt,
    }) => {
      const page = await pageAt(screen, { reducedMotion: "reduce" });
      await page.goto(path);
      await settle(page);
      const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      const found = violations.map(
        (v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(" ")).join("; ")})`,
      );
      expect(found).toEqual([]);
    });
  }
}
