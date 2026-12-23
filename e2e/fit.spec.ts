// The home page's own targets from CLAUDE.md and docs/DESIGN.md, in every browser.
import { type Screen, expect, measureHome, settle, sizeName, test } from "./support";

const APPROVED_DESKTOP: Screen[] = [
  { width: 2000, height: 1170 },
  { width: 1920, height: 960 },
  { width: 1440, height: 900 },
  { width: 1366, height: 650 },
  { width: 1280, height: 600 },
];

for (const screen of APPROVED_DESKTOP) {
  test(`the home page fits one window without scrolling at ${sizeName(screen)}`, async ({
    pageAt,
  }) => {
    const page = await pageAt(screen);
    await page.goto("/");
    await settle(page);
    const layout = await page.evaluate(measureHome);
    expect(layout.docHeight, "page height").toBeLessThanOrEqual(layout.winHeight);
    expect(layout.docWidth, "page width").toBeLessThanOrEqual(layout.winWidth);
  });
}

// The last three are a 1920x1080 monitor with a browser's bars taken off.
for (const screen of [...APPROVED_DESKTOP, { width: 1920, height: 969 }, { width: 1920, height: 953 }, { width: 1920, height: 911 }]) {
  test(`the home page's picture ends above the row of tools at ${sizeName(screen)}`, async ({ pageAt }) => {
    const page = await pageAt(screen, { reducedMotion: "reduce" });
    await page.goto("/");
    await settle(page);
    const row = (await page.getByRole("tablist").boundingBox())!;
    for (const tab of await page.getByRole("tab").all()) {
      await tab.click();
      const shown = page.locator(`#${await tab.getAttribute("aria-controls")}`);
      await expect(shown).toHaveAttribute("data-shown");
      for (const picture of await shown.locator("img").filter({ visible: true }).all()) {
        const box = (await picture.boundingBox())!;
        expect.soft(box.y + box.height, `bottom of ${await tab.innerText()}`).toBeLessThanOrEqual(row.y);
      }
    }
  });
}

const PHONES: Screen[] = [
  { width: 390, height: 844, mobile: true },
  { width: 360, height: 780, mobile: true },
];

for (const screen of PHONES) {
  test(`on a ${sizeName(screen)} the panel and both download buttons are on the first screen`, async ({
    pageAt,
  }) => {
    const page = await pageAt(screen);
    await page.goto("/");
    await settle(page);
    const layout = await page.evaluate(measureHome);
    expect(layout.panelBottom, "bottom of the panel").toBeLessThanOrEqual(layout.winHeight);
    expect(layout.windowsButton.bottom, "bottom of Download for Windows").toBeLessThanOrEqual(
      layout.winHeight,
    );
    expect(layout.linuxButton.bottom, "bottom of Download for Linux").toBeLessThanOrEqual(
      layout.winHeight,
    );
  });
}

test("on a 375x667 phone the panel and the gold button are on the first screen", async ({
  pageAt,
}) => {
  const page = await pageAt({ width: 375, height: 667, mobile: true });
  await page.goto("/");
  await settle(page);
  const layout = await page.evaluate(measureHome);
  expect(layout.panelBottom, "bottom of the panel").toBeLessThanOrEqual(layout.winHeight);
  expect(layout.mainButton.bottom, "bottom of the gold button").toBeLessThanOrEqual(
    layout.winHeight,
  );
});

for (const screen of [
  { width: 390, height: 844, mobile: true },
  { width: 320, height: 640, mobile: true },
]) {
  test(`the home page does not scroll sideways on a ${sizeName(screen)}`, async ({ pageAt }) => {
    const page = await pageAt(screen);
    await page.goto("/");
    await settle(page);
    const layout = await page.evaluate(measureHome);
    expect(layout.docWidth, "page width").toBeLessThanOrEqual(layout.winWidth);
    expect(layout.textOutside, "text past the window's edges").toEqual([]);
  });
}

// The Skip panel is hidden on a phone, so its file must not be downloaded there.
test("on a 390x844 (phone) no Skip panel file is requested", async ({ pageAt }) => {
  const page = await pageAt({ width: 390, height: 844, mobile: true });
  const skips: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("panel-skip")) skips.push(request.url());
  });
  await page.goto("/", { waitUntil: "networkidle" });
  await settle(page);
  expect(skips).toEqual([]);
});
