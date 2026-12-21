// The Download page at every sweep size, with its fold-out closed and open: nothing may stick out
// past the window's sides. Chromium only.
import { SWEEP_SIZES, expect, measureSideways, settle, sizeName, test } from "./support";

for (const screen of SWEEP_SIZES) {
  test(`at ${sizeName(screen)} the Download page does not scroll sideways, with the fold-out closed or open`, async ({
    pageAt,
  }) => {
    const page = await pageAt(screen, { reducedMotion: "reduce" });
    await page.goto("/download/");
    await settle(page);
    const closed = await page.evaluate(measureSideways);
    expect.soft(closed.docWidth, "page width, fold-out closed").toBeLessThanOrEqual(closed.winWidth);
    expect.soft(closed.outside, "past the window's edges, fold-out closed").toEqual([]);
    await page.locator("summary").click();
    await expect(page.locator("details")).toHaveAttribute("open");
    const open = await page.evaluate(measureSideways);
    expect.soft(open.docWidth, "page width, fold-out open").toBeLessThanOrEqual(open.winWidth);
    expect.soft(open.outside, "past the window's edges, fold-out open").toEqual([]);
  });
}
