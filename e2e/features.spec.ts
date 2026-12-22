// The Features page (decisions 45 to 47): its pictures, its first screen on a phone, and the links
// in and out. The checks every page gets (status, console, keyboard order, axe, contrast, links)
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
  test(`on a ${sizeName(screen)} the Features page's first screen shows the heading, the whole panel and the Download button`, async ({
    pageAt,
  }) => {
    const page = await pageAt(screen);
    await page.goto("/features/");
    await settle(page);
    const parts = {
      heading: page.locator("h1"),
      panel: page.locator("img[src*='panel-skip']"),
      "Download button": page.locator("main").getByRole("link", { name: "Download", exact: true }).first(),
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

test("on the Features page the first-screen panel loads at once and every other picture waits until needed", async ({
  pageAt,
}) => {
  const page = await pageAt(DESKTOP);
  await page.goto("/features/");
  const panel = page.locator("img[src*='panel-skip']");
  await expect(panel).toHaveAttribute("fetchpriority", "high");
  expect(await panel.getAttribute("loading"), "panel loading").not.toBe("lazy");
  const others = await page
    .locator("img:not([src*='panel-skip'])")
    .evaluateAll((imgs) => imgs.map((img) => [img.getAttribute("src"), img.getAttribute("loading")]));
  expect(others.length).toBeGreaterThan(0);
  for (const [src, loading] of others) expect(loading, `${src} loading`).toBe("lazy");
});

for (const [screen, crop] of [
  [{ width: 390, height: 844, mobile: true }, "phone"],
  [DESKTOP, "wide"],
] as const) {
  test(`on a ${sizeName(screen)} the Features page loads the ${crop} crop of every tool picture`, async ({
    pageAt,
  }) => {
    const page = await pageAt(screen, { reducedMotion: "reduce" });
    await page.goto("/features/");
    await settle(page);
    const tools = (await page.evaluate(loadPictures)).filter((p) => p.src.includes("/features/"));
    expect(tools.length, "tool pictures").toBe(6);
    for (const { src } of tools) {
      if (crop === "phone") expect(src, "phone crop").toContain("-phone-");
      else expect(src, "wide crop").not.toContain("-phone-");
    }
  });
}

test("the Features page ends with links to the Download page and to the app's full feature list", async ({
  pageAt,
}) => {
  const page = await pageAt(DESKTOP);
  await page.goto("/features/");
  const main = page.locator("main");
  await expect(main.getByRole("link", { name: "Download", exact: true }).last()).toHaveAttribute(
    "href",
    "/download/",
  );
  await expect(main.getByRole("link", { name: "Every feature in detail" })).toHaveAttribute(
    "href",
    FEATURES_DOC,
  );
});

test('the home page\'s "See every feature" and the top bar\'s Features lead to the Features page', async ({
  pageAt,
}) => {
  const page = await pageAt(DESKTOP);
  await page.goto("/");
  await page.getByRole("link", { name: "See every feature" }).click();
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
