import type { Page } from "@playwright/test";
import { DESKTOP, expect, settle, test } from "./support";

const KEEP = "img[src*='panel-keep']";
const SKIP = "img[src*='panel-skip']";
const MAIN = "[class*='beside'] [class*='buttons'] a[href$='.exe']";

/** Animations and transitions on the page right now, and the motion styles of the moving parts. */
function motion(page: Page) {
  return page.evaluate(
    ([keep, skip, main]) => ({
      running: document
        .getAnimations()
        .map((a) => `${a.constructor.name} on ${(a.effect as KeyframeEffect | null)?.target?.tagName}`),
      keepAnimation: getComputedStyle(document.querySelector(keep)!).animationName,
      skipAnimation: getComputedStyle(document.querySelector(skip)!).animationName,
      mainTransition: getComputedStyle(document.querySelector(main)!).transitionDuration,
      mainTransform: getComputedStyle(document.querySelector(main)!).transform,
    }),
    [KEEP, SKIP, MAIN],
  );
}

test("with reduced motion requested, the panels do not rise and the main button does not move", async ({
  pageAt,
}) => {
  const page = await pageAt(DESKTOP, { reducedMotion: "reduce" });
  // After "load", so the stylesheet is applied: before it, every style reads as its default.
  await page.goto("/");
  const onLoad = await motion(page);
  expect(onLoad.running, "animations after loading").toEqual([]);
  expect(onLoad.keepAnimation).toBe("none");
  expect(onLoad.skipAnimation).toBe("none");
  expect(onLoad.mainTransition).toBe("0s");

  await settle(page);
  await page.hover(MAIN);
  const onHover = await motion(page);
  expect(onHover.running, "animations on hover").toEqual([]);
  expect(onHover.mainTransform, "main button position on hover").toBe("none");
});

// Shows the test above can see motion: without the request, the same probes find it.
test("without reduced motion requested, the panels rise and the main button lifts on hover", async ({
  pageAt,
}) => {
  const page = await pageAt(DESKTOP);
  // After "load", so the stylesheet is applied: before it, every style reads as its default.
  await page.goto("/");
  const onLoad = await motion(page);
  expect(onLoad.keepAnimation).toMatch(/rise/);
  expect(onLoad.skipAnimation).toMatch(/rise/);
  expect(onLoad.mainTransition).not.toBe("0s");

  await settle(page);
  await page.hover(MAIN);
  await expect.poll(async () => (await motion(page)).mainTransform).not.toBe("none");
});
