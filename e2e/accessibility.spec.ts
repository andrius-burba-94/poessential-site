import AxeBuilder from "@axe-core/playwright";
import { DESKTOP, PAGES, PHONE, contrastProblems, expect, settle, sizeName, test } from "./support";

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

    // axe leaves text over the warm light unchecked ("incomplete"), so contrast has its own test.
    test(`all text on ${name} at ${sizeName(screen)} meets WCAG AA contrast, also over the warm light`, async ({
      pageAt,
    }) => {
      const page = await pageAt(screen, { reducedMotion: "reduce" });
      await page.goto(path);
      await settle(page);
      expect(await page.evaluate(contrastProblems)).toEqual([]);
    });
  }
}

// The contrast test above works from colours in the CSS, so it cannot see a shadow painted over
// text. This one measures the caption under the panels as painted, in eight pieces.
test("the panel's shadow does not fall over the caption on the home page", async ({ pageAt }) => {
  const page = await pageAt(DESKTOP, { reducedMotion: "reduce" });
  await page.goto("/");
  await settle(page);
  const clip = await page.locator("figcaption").evaluate((caption) => {
    const text = document.createRange();
    text.selectNodeContents(caption);
    const { x, y, width, height } = text.getBoundingClientRect();
    return { x, y, width, height };
  });
  const png = (await page.screenshot({ clip })).toString("base64");
  // Read on an empty page: the site's own policy would refuse the picture.
  const reader = await page.context().newPage();
  const ratios = await reader.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = [image.width, image.height];
    const context = canvas.getContext("2d")!;
    context.drawImage(image, 0, 0);
    const piece = Math.floor(image.width / 8);
    return Array.from({ length: 8 }, (_, i) => {
      const { data: rgba } = context.getImageData(i * piece, 0, piece, image.height);
      const light: number[] = [];
      for (let p = 0; p < rgba.length; p += 4) {
        const [r, g, b] = [rgba[p], rgba[p + 1], rgba[p + 2]].map((c) =>
          c / 255 <= 0.03928 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4,
        );
        light.push(0.2126 * r + 0.7152 * g + 0.0722 * b);
      }
      return (Math.max(...light) + 0.05) / (Math.min(...light) + 0.05);
    });
  }, png);
  const pieces = `contrast by piece: ${ratios.map((r) => r.toFixed(1)).join(", ")}`;
  expect(Math.min(...ratios), pieces).toBeGreaterThanOrEqual(4.5);
});
