// No panel is shown larger than its file: the browser's srcset choice has at least one file pixel
// for every screen pixel. Chromium only.
import { type Screen, expect, settle, sizeName, test } from "./support";

const DESKTOPS: [number, number][] = [
  [2000, 1170],
  [1440, 900],
  [1280, 600],
  [1024, 600],
  [960, 1040],
  [800, 900],
];
const SCREENS: Screen[] = [
  ...DESKTOPS.flatMap(([width, height]) =>
    [1, 1.25, 1.5, 2].map((dpr) => ({ width, height, dpr })),
  ),
  { width: 3840, height: 2160, dpr: 1 },
  { width: 2560, height: 1440, dpr: 1.5 },
  // Phones at density 3, where most of them are, and two at 2.
  ...[
    [430, 932],
    [414, 896],
    [390, 844],
    [375, 667],
    [360, 780],
    [320, 640],
  ].map(([width, height]) => ({ width, height, mobile: true, dpr: 3 })),
  { width: 390, height: 844, mobile: true, dpr: 2 },
  { width: 360, height: 780, mobile: true, dpr: 2 },
];

for (const screen of SCREENS) {
  test(`at ${sizeName(screen)} every picture of the tools is at least as sharp as the screen`, async ({
    pageAt,
  }) => {
    const page = await pageAt(screen, { reducedMotion: "reduce" });
    await page.goto("/");
    await settle(page);
    const panels: { file?: string; fileWidth: number; needed: number }[] = [];
    for (const tab of await page.getByRole("tab").all()) {
      await tab.click();
      const id = (await tab.getAttribute("aria-controls"))!;
      await expect(page.locator(`#${id}`)).toHaveAttribute("data-shown");
      panels.push(...(await page.evaluate(measure)));
    }
    expect(panels.length, "pictures shown").toBeGreaterThanOrEqual(5);
    for (const panel of panels) {
      expect(panel.fileWidth, `${panel.file} for ${panel.needed.toFixed(1)} screen pixels`)
        .toBeGreaterThanOrEqual(panel.needed - 0.5); // half a pixel for rounding
    }
  });
}

/** The files of the pictures on show, with the screen pixels each has to fill. */
async function measure() {
  const shown = [...document.querySelectorAll<HTMLImageElement>("[data-shown] img")].filter(
    (img) => img.getClientRects().length > 0,
  );
  return Promise.all(
    shown.map(async (img) => {
      // naturalWidth of a srcset picture is scaled by the density the browser picked, so load the
      // chosen file on its own to read its real pixel width.
      const file = new Image();
      file.src = img.currentSrc;
      await file.decode();
      return {
        file: img.currentSrc.split("/").pop(),
        fileWidth: file.naturalWidth,
        needed: img.getBoundingClientRect().width * devicePixelRatio,
      };
    }),
  );
}

// docs/PLAN.md section 2: pictures may weigh at most 170 KB on a computer.
const PICTURE_BUDGET = 170 * 1024;

test("at 2000x1170 the pictures weigh no more than the 170 KB computer budget", async ({
  pageAt,
}) => {
  const page = await pageAt({ width: 2000, height: 1170 }, { reducedMotion: "reduce" });
  await page.goto("/", { waitUntil: "networkidle" });
  await settle(page);
  const pictures = await page.evaluate(() =>
    (performance.getEntriesByType("resource") as PerformanceResourceTiming[])
      .filter(
        (e) =>
          e.initiatorType === "img" || /\.(webp|avif|png|jpe?g|gif|svg)$/.test(new URL(e.name).pathname),
      )
      .map((e) => ({ file: new URL(e.name).pathname, bytes: e.transferSize })),
  );
  const total = pictures.reduce((sum, p) => sum + p.bytes, 0);
  expect(pictures.length, "pictures loaded").toBeGreaterThan(0);
  expect(total, `picture bytes: ${JSON.stringify(pictures)}`).toBeLessThanOrEqual(PICTURE_BUDGET);
});
