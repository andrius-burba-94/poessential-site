// The Features page across window sizes: nothing sticks out sideways, and every picture is at
// least as sharp as the screen, in the version made for its width. Chromium only.
import {
  SWEEP_SIZES,
  type Screen,
  expect,
  loadPictures,
  measureSideways,
  settle,
  sizeName,
  test,
} from "./support";

for (const screen of SWEEP_SIZES) {
  test(`at ${sizeName(screen)} the Features page does not scroll sideways`, async ({ pageAt }) => {
    const page = await pageAt(screen, { reducedMotion: "reduce" });
    await page.goto("/features/");
    await settle(page);
    const layout = await page.evaluate(measureSideways);
    expect.soft(layout.docWidth, "page width").toBeLessThanOrEqual(layout.winWidth);
    expect.soft(layout.outside, "past the window's edges").toEqual([]);
  });
}

// The widths where the pictures change: whole windows (1600, and 1019 to 1100) or a part of them
// (1599, 1018), the two-column layout (1100/1101) and the phone crops (520/521), plus common screens.
const WIDTHS: [number, number][] = [
  [2000, 1170],
  [1600, 900],
  [1599, 900],
  [1440, 900],
  [1366, 768],
  [1101, 800],
  [1100, 800],
  [1024, 768],
  [1018, 768],
  [521, 900],
  [520, 900],
  [430, 932],
  [414, 896],
  [390, 844],
  [375, 667],
  [360, 780],
  [320, 640],
];
// Densities 1 and 2 everywhere; phones also at 3, where most of them are (the owner's rule: never
// show a picture larger than its file).
const SCREENS: Screen[] = WIDTHS.flatMap(([width, height]) =>
  (width <= 430 ? [1, 2, 3] : [1, 2]).map((dpr) => ({ width, height, dpr, mobile: width <= 520 })),
);

for (const screen of SCREENS) {
  const crop = screen.width <= 520 ? "phone" : screen.width <= 1018 || (screen.width > 1100 && screen.width < 1600) ? "part" : "whole";
  test(`at ${sizeName(screen)} every Features picture is at least as sharp as the screen, in its ${crop} version`, async ({
    pageAt,
  }) => {
    const page = await pageAt(screen, { reducedMotion: "reduce" });
    await page.goto("/features/");
    await settle(page);
    const pictures = await page.evaluate(loadPictures);
    // The clip's still, the four answers, the price check's three and the six tools.
    expect(pictures.length, "pictures shown").toBe(14);
    for (const p of pictures) {
      expect
        .soft(p.fileWidth, `${p.src} for ${(p.renderedWidth * p.dpr).toFixed(1)} screen pixels`)
        .toBeGreaterThanOrEqual(p.renderedWidth * p.dpr - 0.5); // half a pixel for rounding
      if (p.src.includes("/features/")) {
        const kind = p.src.includes("-phone-") ? "phone" : /-(crop|wide)-/.test(p.src) ? "part" : "whole";
        if (!p.src.includes("-wide-")) expect.soft(kind, p.src).toBe(crop);
        else expect.soft(crop, p.src).not.toBe("phone");
      }
    }
  });
}
