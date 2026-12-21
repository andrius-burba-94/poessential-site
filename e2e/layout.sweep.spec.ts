// Decision 37: the home page works on every kind of screen. A compact sample chosen to sit on the
// layout's edges (900/901 and 1000/1001 wide, 1279/1280, 600/650/700 tall), plus common and odd
// screens. Chromium only; the approved sizes run in every browser in fit.spec.ts.
import { type Screen, expect, measureHome, settle, sizeName, test } from "./support";

const phone = (width: number, height: number): Screen => ({ width, height, mobile: true });

const SIZES: Screen[] = [
  // The edges of the one-window layout.
  ...[901, 1000, 1001, 1279, 1280].flatMap((width) =>
    [600, 650, 700].map((height) => ({ width, height })),
  ),
  // Netbooks, laptops and desktops.
  { width: 1024, height: 600 },
  { width: 1024, height: 650 },
  { width: 1024, height: 768 },
  { width: 1100, height: 620 },
  { width: 1280, height: 720 },
  { width: 1280, height: 1024 },
  { width: 1366, height: 768 },
  { width: 1440, height: 900 },
  { width: 1512, height: 982 },
  { width: 1600, height: 900 },
  { width: 1680, height: 1050 },
  { width: 1920, height: 1080 },
  { width: 2000, height: 1170 },
  // Wide and very large.
  { width: 2560, height: 1440 },
  { width: 3440, height: 1440 },
  { width: 3840, height: 2160 },
  // Too short for one window: may scroll, must not break.
  { width: 1280, height: 520 },
  { width: 1366, height: 560 },
  // Just below the side-by-side layout, and half-screen windows.
  { width: 900, height: 600 },
  { width: 900, height: 1000 },
  { width: 701, height: 600 },
  { width: 960, height: 1040 },
  { width: 960, height: 1080 },
  { width: 1000, height: 1000 },
  { width: 1001, height: 1000 },
  // Portrait tablets and monitors.
  { width: 768, height: 1024 },
  { width: 800, height: 1280 },
  { width: 1080, height: 1920 },
  // Phones, upright and on their side.
  phone(320, 568),
  phone(360, 780),
  phone(375, 667),
  phone(390, 844),
  phone(412, 915),
  phone(667, 375),
  phone(844, 390),
  phone(932, 430),
];

for (const screen of SIZES) {
  const { width, height } = screen;
  const oneWindow = width > height && width >= 901 && height >= 600;
  // Decisions 32 and 35: from 701 to 900 wide, and up to 1000 wide on windows at least as tall as
  // wide (a half-screen window), the panel goes under the text; wider, it sits beside it.
  const stacked = width > 700 && (width <= 900 || (width <= 1000 && height >= width));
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
