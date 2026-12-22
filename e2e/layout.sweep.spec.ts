// Decision 37: the home page works on every kind of screen. A compact sample chosen to sit on the
// layout's edges (900/901 and 1000/1001 wide, 1279/1280, 600/650/700 tall), plus common and odd
// screens. Chromium only; the approved sizes run in every browser in fit.spec.ts.
import { SWEEP_SIZES as SIZES, expect, measureHome, settle, sizeName, test } from "./support";

for (const screen of SIZES) {
  const { width, height } = screen;
  const oneWindow = width > height && width >= 901 && height >= 600;
  // Decisions 32, 35 and 57: from 701 to 900 wide, and up to 1279 wide on windows at least as tall
  // as wide (half a screen, an upright monitor), the panel goes under the text; wider, beside it.
  const stacked = width > 700 && (width <= 900 || (width <= 1279 && height >= width));
  const rules = [
    oneWindow ? "fits one window" : null,
    "does not scroll sideways",
    "keeps the headline off the panel",
    width > 700 ? "keeps the buttons on one row" : "keeps each button on one line",
    width > 700 ? (stacked ? "puts the panel under the text" : "puts the panel beside the text") : null,
  ].filter(Boolean);

  test(`at ${sizeName(screen)} the home page ${rules.join(", ")}`, async ({ pageAt }) => {
    // Reduced motion: the end state is the same and there is no rise to wait for.
    const page = await pageAt(screen, { reducedMotion: "reduce" });
    await page.goto("/");
    await settle(page);
    const layout = await page.evaluate(measureHome);

    if (oneWindow) {
      expect.soft(layout.docHeight, "page height").toBeLessThanOrEqual(layout.winHeight);
    }
    expect.soft(layout.docWidth, "page width").toBeLessThanOrEqual(layout.winWidth);
    expect.soft(layout.textOutside, "text past the window's edges").toEqual([]);
    expect.soft(layout.headlineOverPanel, "headline text over a panel").toEqual([]);
    expect.soft(layout.buttonLines, "lines per button label").toEqual([1, 1]);
    if (width > 700) {
      expect
        .soft(Math.abs(layout.windowsButton.top - layout.linuxButton.top), "buttons on one row")
        .toBeLessThanOrEqual(1);
      if (stacked) {
        expect.soft(layout.panelTop, "panel top, under the text").toBeGreaterThanOrEqual(layout.textBottom);
      } else {
        expect.soft(layout.panelTop, "panel top, beside the text").toBeLessThan(layout.textBottom);
      }
    }
  });
}
