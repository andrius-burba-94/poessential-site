// The home page's moving picture (app/showcase.tsx): it goes from tool to tool by itself, waits
// when someone is on it, stops for good on Pause or a choice, and stays still when the system asks
// for reduced motion.
import type { Page } from "@playwright/test";
import { DESKTOP, PHONE, expect, settle, sizeName, test } from "./support";

const NAMES = ["Item check", "Price check", "Passive tree", "Guide gap", "Patch impact", "Loot filter"];

const chosen = (page: Page) => page.locator("[role='tab'][aria-selected='true'] b");
const shownPicture = (page: Page) => page.locator("[role='tabpanel'][data-shown]");
/** Runs the 8-second clock of the chosen tool out at once. */
const finishClock = (page: Page) =>
  page.evaluate(() => {
    const clock = document.getAnimations().find((a) => (a as CSSAnimation).animationName?.endsWith("clock"));
    clock?.finish();
    return Boolean(clock);
  });
const clockSeconds = (page: Page) =>
  page.evaluate(() => {
    const clock = document.getAnimations().find((a) => (a as CSSAnimation).animationName?.endsWith("clock"));
    return Number(clock?.effect?.getComputedTiming().duration) / 1000;
  });
const clockState = (page: Page) =>
  page.evaluate(
    () =>
      document.getAnimations().find((a) => (a as CSSAnimation).animationName?.endsWith("clock"))?.playState ??
      "none",
  );

for (const screen of [DESKTOP, PHONE]) {
  test(`at ${sizeName(screen)} the picture goes through all six tools and back, and nothing else on the page moves`, async ({
    pageAt,
  }) => {
    const page = await pageAt(screen);
    await page.goto("/");
    await settle(page);
    await page.mouse.move(2, 2); // not on the picture or the names
    const places = () =>
      page.evaluate(() =>
        [...document.querySelectorAll("h1, [role='tablist'], a[href='/features/'], footer")].map((e) => {
          const r = e.getBoundingClientRect();
          return [Math.round(r.top + scrollY), Math.round(r.height)];
        }),
      );
    const before = await places();
    for (const name of [...NAMES.slice(1), NAMES[0]]) {
      await expect.poll(() => finishClock(page), { message: "the clock runs" }).toBe(true);
      await expect(chosen(page)).toHaveText(name);
      await expect(shownPicture(page), "one picture on show").toHaveCount(1);
      await expect(shownPicture(page)).toHaveAccessibleName(new RegExp(`^${name}`));
      const picture = shownPicture(page).locator("img").first();
      expect(
        await picture.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0),
        `the ${name} picture has arrived`,
      ).toBe(true);
      expect(await places(), `places on the page at ${name}`).toEqual(before);
    }
  });
}

for (const screen of [DESKTOP, PHONE]) {
  test(`at ${sizeName(screen)} later pictures are not downloaded with the page, and each only once and in the right version`, async ({
    pageAt,
  }) => {
    const page = await pageAt(screen);
    const files: string[] = [];
    page.on("request", (r) => {
      const { pathname } = new URL(r.url());
      if (pathname.startsWith("/images/")) files.push(pathname.split("/").at(-1)!);
    });
    await page.goto("/", { waitUntil: "networkidle" });
    await settle(page);
    expect(files.filter((f) => !f.startsWith("panel-")), "with the page").toEqual([]);
    for (const tab of await page.getByRole("tab").all()) {
      await tab.click();
      await expect(page.locator(`#${await tab.getAttribute("aria-controls")}`)).toHaveAttribute("data-shown");
    }
    const later = files.filter((f) => !f.startsWith("panel-"));
    // On a computer the price check has a second panel behind the first.
    expect(later.map((f) => f.split("-").slice(0, 2).join("-")), "the files of each tool").toEqual([
      "price-unique",
      ...(screen.mobile ? [] : ["price-exchange"]),
      "passive-tree",
      "guide-gap",
      "patch-impact",
      "loot-filter",
    ]);
    for (const f of later) expect(f.includes("-phone-"), `${f} at ${sizeName(screen)}`).toBe(Boolean(screen.mobile));
  });
}

test("a slow picture is waited for, and one that fails does not stop the others", async ({ pageAt }) => {
  const page = await pageAt(DESKTOP);
  let release = () => {};
  const held = new Promise<void>((done) => (release = done));
  await page.route("**/passive-tree-crop-*", async (route) => {
    await held;
    await route.continue();
  });
  await page.route("**/guide-gap-crop-*", (route) => route.abort());
  await page.goto("/");
  await settle(page);
  await page.mouse.move(2, 2);
  await expect.poll(() => finishClock(page)).toBe(true);
  await expect(page.locator("#picture-price")).toHaveAttribute("data-shown");
  await expect.poll(() => finishClock(page)).toBe(true);
  await expect(chosen(page)).toHaveText("Passive tree");
  await expect(page.locator("#picture-price"), "the last picture stays").toHaveAttribute("data-shown");
  expect(await clockState(page), "the clock waits for the picture").toBe("none");
  release();
  await expect(page.locator("#picture-tree")).toHaveAttribute("data-shown");
  await expect.poll(() => finishClock(page)).toBe(true);
  await expect(chosen(page)).toHaveText("Guide gap");
  await expect(page.locator("#picture-gap"), "the failed picture's description").toHaveAttribute("data-shown");
  await expect.poll(() => finishClock(page)).toBe(true);
  await expect(chosen(page)).toHaveText("Patch impact");
});

for (const [late, file] of [["front", "price-unique"], ["back", "price-exchange"]]) {
  test(`the price check waits for both panels when the ${late} one is slow`, async ({ pageAt }) => {
    const page = await pageAt(DESKTOP);
    let release = () => {};
    const held = new Promise<void>((done) => (release = done));
    await page.route(`**/${file}-*`, async (route) => {
      await held;
      await route.continue();
    });
    await page.goto("/");
    await settle(page);
    const other = file === "price-unique" ? "price-exchange" : "price-unique";
    const arrived = page.waitForResponse((r) => r.url().includes(other));
    await page.getByRole("tab", { name: /^Price check/ }).click();
    await arrived;
    await expect(page.locator("#picture-check"), "the last picture stays").toHaveAttribute("data-shown");
    await expect(page.locator("#picture-price")).not.toHaveAttribute("data-shown");
    release();
    await expect(page.locator("#picture-price")).toHaveAttribute("data-shown");
  });
}

test("Play starts the pictures for someone using the keyboard too", async ({ pageAt }) => {
  const page = await pageAt(DESKTOP);
  await page.goto("/");
  await settle(page);
  await page.mouse.move(2, 2);
  await page.getByRole("button", { name: "Pause the pictures" }).focus();
  await page.keyboard.press("Enter");
  expect(await clockState(page)).toBe("none");
  await page.keyboard.press("Enter");
  await expect.poll(() => clockState(page)).toBe("running");
  expect(await clockSeconds(page), "seconds for each tool").toBe(8);
});

test('"See how they work" leads to the tool someone chose', async ({ pageAt }) => {
  const page = await pageAt(DESKTOP);
  await page.goto("/");
  await settle(page);
  await page.getByRole("tab", { name: "Loot filter" }).click();
  await page.getByRole("link", { name: "See how they work" }).click();
  await expect(page).toHaveURL(/\/features\/#filter$/);
  await expect(page.locator("h2#filter")).toBeInViewport();
});

test("Pause stops the pictures and Play starts them again", async ({ pageAt }) => {
  const page = await pageAt(DESKTOP);
  await page.goto("/");
  await settle(page);
  await expect.poll(() => clockState(page)).toBe("running");
  await page.getByRole("button", { name: "Pause the pictures" }).click();
  await page.mouse.move(2, 2);
  expect(await clockState(page)).toBe("none");
  await expect(chosen(page)).toHaveText(NAMES[0]);
  await page.getByRole("button", { name: "Play the pictures" }).click();
  await page.mouse.move(2, 2);
  await expect.poll(() => clockState(page)).toBe("running");
});

test("the clock waits while the pointer is on the picture", async ({ pageAt }) => {
  const page = await pageAt(DESKTOP);
  await page.goto("/");
  await settle(page);
  await shownPicture(page).hover();
  await expect.poll(() => clockState(page)).toBe("paused");
  await page.mouse.move(2, 2);
  await expect.poll(() => clockState(page)).toBe("running");
});

test("choosing a tool shows its picture and ends the automatic change", async ({ pageAt }) => {
  const page = await pageAt(DESKTOP);
  await page.goto("/");
  await settle(page);
  await page.getByRole("tab", { name: /^Patch impact/ }).click();
  await expect(chosen(page)).toHaveText("Patch impact");
  await expect(page.locator("#picture-patch")).toHaveAttribute("data-shown");
  await expect(shownPicture(page).getByRole("img")).toHaveAccessibleName(/^Patch impact/);
  await page.mouse.move(2, 2);
  expect(await clockState(page)).toBe("none");
  await expect(page.getByRole("button", { name: "Play the pictures" })).toBeVisible();
});

test("the arrow keys, Home and End move between the tools", async ({ pageAt }) => {
  const page = await pageAt(DESKTOP);
  await page.goto("/");
  await settle(page);
  await page.getByRole("tab", { selected: true }).focus();
  for (const [key, name] of [
    ["ArrowRight", NAMES[1]],
    ["End", NAMES[5]],
    ["ArrowRight", NAMES[0]],
    ["ArrowLeft", NAMES[5]],
    ["Home", NAMES[0]],
  ]) {
    await page.keyboard.press(key);
    await expect(chosen(page), key).toHaveText(name);
    await expect(page.locator("[role='tab']:focus b"), `focus after ${key}`).toHaveText(name);
  }
  // Alt+Left is the browser's Back, not the previous tool.
  await page.evaluate(() => {
    const press = new KeyboardEvent("keydown", { key: "ArrowRight", altKey: true, bubbles: true, cancelable: true });
    document.activeElement!.dispatchEvent(press);
  });
  await expect(chosen(page)).toHaveText(NAMES[0]);
});

test("with reduced motion requested, the picture stays and there is no Pause button", async ({ pageAt }) => {
  const page = await pageAt(DESKTOP, { reducedMotion: "reduce" });
  await page.goto("/");
  await settle(page);
  expect(await clockState(page)).toBe("none");
  await expect(page.getByRole("button", { name: /the pictures/ })).toHaveCount(0);
  await page.getByRole("tab", { name: /^Guide gap/ }).click();
  await expect(page.locator("#picture-gap")).toHaveAttribute("data-shown");
  await expect(shownPicture(page).getByRole("img")).toHaveAccessibleName(/^Guide gap/);
});

test("without JavaScript the Keep panel shows, and no button is there that would do nothing", async ({
  pageAt,
}) => {
  const page = await pageAt(DESKTOP, { javaScriptEnabled: false });
  await page.goto("/");
  await expect(page.locator("img[src*='panel-keep']")).toBeVisible();
  await expect(page.getByRole("button", { name: /the pictures/ })).toHaveCount(0);
  for (const tab of await page.getByRole("tab").all()) await expect(tab).toBeDisabled();
});
