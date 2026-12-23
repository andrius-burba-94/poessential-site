// The Features page (decisions 45, 47 and 56): its clip and pictures, its first screen on a
// phone, and the links in and out. The checks every page gets (status, console, keyboard order, axe, contrast, links)
// come from PAGES in support.ts; the size and sharpness sweeps are in features.sweep.spec.ts.
import { DESKTOP, PAGES, expect, loadPictures, settle, sizeName, test } from "./support";

const FEATURES_DOC = "https://github.com/andrius-burba-94/PoEssential/blob/main/docs/features.md";

test("the passive tree picture says it is a made-up sample tree", async ({ pageAt }) => {
  const page = await pageAt(DESKTOP);
  await page.goto("/features/");
  const figure = page.locator("figure").filter({ has: page.locator("img[src*='passive-tree']") });
  await expect(figure.locator("figcaption")).toHaveText(
    "A made-up sample tree. The app shows your game's real passive tree.",
  );
});

test("the Features page says its pictures are filled with sample data", async ({ pageAt }) => {
  const page = await pageAt(DESKTOP);
  await page.goto("/features/");
  await expect(page.locator("main")).toContainText(/sample data/);
});

for (const screen of [
  { width: 390, height: 844, mobile: true },
  { width: 360, height: 780, mobile: true },
]) {
  test(`on a ${sizeName(screen)} the Features page's first screen shows the heading, the clip's still and the way to the downloads`, async ({
    pageAt,
  }) => {
    const page = await pageAt(screen);
    await page.goto("/features/");
    await settle(page);
    const parts = {
      heading: page.locator("h1"),
      still: page.locator("img[src*='/clip-']"),
      "Go to downloads": page.getByRole("link", { name: "Go to downloads" }).first(),
    };
    for (const [name, part] of Object.entries(parts)) {
      await expect(part, `${name} is shown`).toBeVisible();
      const box = (await part.boundingBox())!;
      expect(box.y, `top of the ${name}`).toBeGreaterThanOrEqual(0);
      expect(box.y + box.height, `bottom of the ${name}`).toBeLessThanOrEqual(screen.height);
    }
  });
}

test("every picture on every page has a width, a height and alt text", async ({ pageAt }) => {
  const page = await pageAt(DESKTOP);
  for (const { path } of PAGES) {
    await page.goto(path);
    const missing = await page.locator("img").evaluateAll((imgs) =>
      imgs
        .filter(
          (img) =>
            !img.getAttribute("width") || !img.getAttribute("height") || !img.getAttribute("alt")?.trim(),
        )
        .map((img) => img.getAttribute("src")),
    );
    expect(missing, `pictures on ${path} without width, height or alt`).toEqual([]);
  }
});

test("on the Features page the clip's still loads at once and every other picture waits until needed", async ({
  pageAt,
}) => {
  const page = await pageAt(DESKTOP);
  await page.goto("/features/");
  const still = page.locator("img[src*='/clip-']");
  await expect(still).toHaveAttribute("fetchpriority", "high");
  expect(await still.getAttribute("loading"), "loading of the clip's still").not.toBe("lazy");
  const others = await page
    .locator("img:not([src*='/clip-'])")
    .evaluateAll((imgs) => imgs.map((img) => [img.getAttribute("src"), img.getAttribute("loading")]));
  expect(others.length).toBeGreaterThan(0);
  for (const [src, loading] of others) expect(loading, `${src} loading`).toBe("lazy");
});

for (const [screen, crop] of [
  [{ width: 390, height: 844, mobile: true }, "phone"],
  [DESKTOP, "part"],
  [{ width: 2000, height: 1170 }, "whole window"],
] as const) {
  test(`on a ${sizeName(screen)} the Features page loads the ${crop} version of every tool picture`, async ({
    pageAt,
  }) => {
    const page = await pageAt(screen, { reducedMotion: "reduce" });
    await page.goto("/features/");
    await settle(page);
    const tools = (await page.evaluate(loadPictures)).filter((p) => p.src.includes("/features/"));
    expect(tools.length, "tool pictures").toBe(6);
    for (const { src } of tools) {
      // Patch impact is shown across the page, in one version for every computer.
      if (crop === "phone") expect(src).toContain("-phone-");
      else if (src.includes("patch-impact")) expect(src).toContain("-wide-");
      else if (crop === "part") expect(src).toContain("-crop-");
      else expect(src).toMatch(/[a-z]-\d+\.webp$/);
      if (crop === "whole window") expect(src).not.toMatch(/-(phone|crop)-/);
    }
  });
}

test("the Features page ends with links to the Download page and to the app's full feature list", async ({
  pageAt,
}) => {
  const page = await pageAt(DESKTOP);
  await page.goto("/features/");
  const main = page.locator("main");
  await expect(main.getByRole("link", { name: "Go to downloads" }).last()).toHaveAttribute(
    "href",
    "/download/",
  );
  await expect(main.getByRole("link", { name: "Full feature list on GitHub" })).toHaveAttribute(
    "href",
    FEATURES_DOC,
  );
});

test('the home page\'s "See how they work" and the top bar\'s Features lead to the Features page', async ({
  pageAt,
}) => {
  const page = await pageAt(DESKTOP);
  await page.goto("/");
  await page.getByRole("link", { name: "See how they work" }).click();
  await expect(page).toHaveURL(/\/features\/$/);
  await expect(page.locator("h1")).toBeVisible();

  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Main" });
  await nav.getByRole("link", { name: "Features", exact: true }).click();
  await expect(page).toHaveURL(/\/features\/$/);
  await expect(nav.getByRole("link", { name: "Features", exact: true })).toHaveAttribute(
    "aria-current",
    "page",
  );
});

test("the clip loads only when it is pressed, plays without controls over its words, and can be paused", async ({
  pageAt,
  browserName,
}) => {
  const page = await pageAt(DESKTOP);
  const media: string[] = [];
  page.on("request", (r) => {
    if (r.url().endsWith(".mp4")) media.push(r.url());
  });
  await page.goto("/features/", { waitUntil: "networkidle" });
  await settle(page);
  expect(media, "clip requests before the press").toEqual([]);
  await page.getByRole("link", { name: /Play the 15-second clip/ }).click();
  const video = page.locator("video");
  await expect(video).toHaveAttribute("poster", /\/images\/clip-\d+\.webp\?[0-9a-f]{8}$/);
  // Playwright's Chromium, and its WebKit on Windows, come without the H.264 decoder of the real
  // ones: there the clip fails and the still comes back.
  if (browserName !== "firefox") return;
  await expect
    .poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime), { message: "the clip runs" })
    .toBeGreaterThan(0.3);
  expect(await video.evaluate((v: HTMLVideoElement) => [v.muted, v.controls])).toEqual([true, false]);
  const button = page.getByRole("button", { name: "Pause the clip" });
  await expect(button, "the keyboard goes on from the button").toBeFocused();
  await page.keyboard.press("Enter");
  await expect(video).toHaveJSProperty("paused", true);
  await expect(video).toHaveJSProperty("controls", true);
  await page.getByRole("button", { name: "Play the clip" }).click();
  await expect(video).toHaveJSProperty("paused", false);
});

for (const screen of [DESKTOP, { width: 390, height: 844, mobile: true }]) {
  test(`at ${sizeName(screen)} Enlarge opens the whole window over the page; Close, Esc and a press beside it return to it`, async ({
    pageAt,
  }) => {
    const page = await pageAt(screen, { reducedMotion: "reduce" });
    await page.goto("/features/");
    await settle(page);
    const link = page.getByRole("link", { name: /Enlarge the picture: Guide gap/ });
    const dialog = page.getByRole("dialog", { name: "Guide gap" });
    const ways = [
      () => dialog.getByRole("button", { name: "Close" }).click(),
      () => page.keyboard.press("Escape"),
      () => page.mouse.click(3, 3),
    ];
    for (const close of ways) {
      await link.click();
      const picture = dialog.getByRole("img");
      await expect(picture).toBeVisible();
      await picture.evaluate((img: HTMLImageElement) => img.decode());
      const box = (await picture.boundingBox())!;
      expect(box.x, "left edge").toBeGreaterThanOrEqual(0);
      expect(box.x + box.width, "right edge").toBeLessThanOrEqual(screen.width);
      expect(box.y + box.height, "bottom edge").toBeLessThanOrEqual(screen.height);
      expect(box.width / box.height, "not squeezed").toBeCloseTo(3192 / 2004, 1);
      await close();
      await expect(dialog).toBeHidden();
      await expect(page).toHaveURL(/\/features\/$/);
    }
  });
}

test("without JavaScript the clip's still is a link to the clip itself", async ({ pageAt, request }) => {
  const page = await pageAt(DESKTOP, { javaScriptEnabled: false });
  await page.goto("/features/");
  const link = page.getByRole("link", { name: /Play the 15-second clip/ });
  const href = await link.getAttribute("href");
  const response = await request.get(href!);
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toBe("video/mp4");
});

test("each section link leads to its section, clear of the bar that stays in view", async ({ pageAt }) => {
  for (const screen of [DESKTOP, { width: 390, height: 844, mobile: true }]) {
    const page = await pageAt(screen, { reducedMotion: "reduce" });
    await page.goto("/features/");
    await settle(page);
    const nav = page.getByRole("navigation", { name: "On this page" });
    for (const link of await nav.getByRole("link").all()) {
      const id = (await link.getAttribute("href"))!.slice(1);
      await page.goto(`/features/#${id}`);
      const heading = page.locator(`h2#${id}`);
      await expect(heading).toBeInViewport();
      const bar = await page.evaluate(() => {
        const bars = [document.querySelector("header")!, document.querySelector("nav[aria-label='On this page']")!];
        return Math.max(0, ...bars.filter((b) => getComputedStyle(b).position === "sticky" && b.getBoundingClientRect().top <= 0).map((b) => b.getBoundingClientRect().bottom));
      });
      expect((await heading.boundingBox())!.y, `${id} below the bar at ${sizeName(screen)}`).toBeGreaterThanOrEqual(bar);
    }
  }
});
