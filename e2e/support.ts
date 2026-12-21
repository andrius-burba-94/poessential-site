// Shared pieces for the browser tests: the pages, window sizes, a page opener and the layout probe.
import { test as base, type Page } from "@playwright/test";

export { expect } from "@playwright/test";

export const GGG_SENTENCE =
  "This product isn't affiliated with or endorsed by Grinding Gear Games in any way.";

export const PAGES = [
  { name: "the home page", path: "/", status: 200 },
  { name: "the not-found page", path: "/no-such-page/", status: 404 },
] as const;

export interface Screen {
  width: number;
  height: number;
  /** Phone emulation: touch, mobile viewport and density 3 (Firefox gets size and density only). */
  mobile?: boolean;
  dpr?: number;
}

export const DESKTOP: Screen = { width: 1440, height: 900 };
export const PHONE: Screen = { width: 390, height: 844, mobile: true };

export const sizeName = (s: Screen) =>
  `${s.width}x${s.height}${s.mobile ? " (phone)" : ""}${s.dpr ? ` at density ${s.dpr}` : ""}`;

interface Options {
  reducedMotion?: "reduce" | "no-preference";
}

export const test = base.extend<{
  /** A fresh page in its own context sized as `screen`. Closed after the test. */
  pageAt: (screen: Screen, options?: Options) => Promise<Page>;
}>({
  pageAt: async ({ browser, browserName, baseURL }, provide) => {
    const contexts: Awaited<ReturnType<typeof browser.newContext>>[] = [];
    await provide(async (screen, options = {}) => {
      // Playwright has no mobile emulation for Firefox.
      const mobile = Boolean(screen.mobile) && browserName !== "firefox";
      const context = await browser.newContext({
        baseURL,
        viewport: { width: screen.width, height: screen.height },
        deviceScaleFactor: screen.dpr ?? (screen.mobile ? 3 : 1),
        isMobile: mobile,
        hasTouch: mobile,
        reducedMotion: options.reducedMotion ?? "no-preference",
      });
      contexts.push(context);
      return context.newPage();
    });
    for (const context of contexts) await context.close();
  },
});

/** Waits until the page has its font, its visible pictures and the end of its load animation. */
export async function settle(page: Page) {
  await page.waitForLoadState("load");
  await page.evaluate(async () => {
    await document.fonts.ready;
    const shown = [...document.images].filter((img) => img.getClientRects().length > 0);
    await Promise.all(
      shown.map((img) => (img.complete ? null : img.decode().catch(() => null))),
    );
    await Promise.all(document.getAnimations().map((a) => a.finished.catch(() => null)));
  });
}

export interface Layout {
  docHeight: number;
  docWidth: number;
  winHeight: number;
  winWidth: number;
  /** Text that sticks out past the left or right edge of the window. */
  textOutside: string[];
  /** Headline text that lies over a visible panel. */
  headlineOverPanel: string[];
  panelBottom: number;
  windowsButton: { top: number; bottom: number };
  linuxButton: { top: number; bottom: number };
  /** Lines each button label takes. */
  buttonLines: number[];
}

/** Measures the home page in the browser. Runs inside the page, so it must stand alone. */
export function measureHome(): Layout {
  const doc = document.documentElement;
  const keep = document.querySelector<HTMLImageElement>("img[src*='panel-keep']")!;
  const skip = document.querySelector<HTMLImageElement>("img[src*='panel-skip']")!;
  const windows = document.querySelector<HTMLAnchorElement>("a[href$='.exe']")!;
  const linux = document.querySelector<HTMLAnchorElement>("a[href$='.AppImage']")!;
  // The Keep panel sits in a crop box; on a phone the crop cuts it short.
  const crop = keep.parentElement!.getBoundingClientRect();

  const textRects = (root: Element) => {
    const rects: { text: string; rect: DOMRect }[] = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!node.textContent?.trim()) continue;
      range.selectNodeContents(node);
      for (const rect of range.getClientRects()) {
        if (rect.width > 1) rects.push({ text: node.textContent.trim().slice(0, 30), rect });
      }
    }
    return rects;
  };
  const overlaps = (a: DOMRect, b: DOMRect) =>
    Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
    Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;

  const panels: DOMRect[] = [];
  for (const img of [keep, skip]) {
    if (getComputedStyle(img).display === "none") continue;
    const r = img.getBoundingClientRect();
    const top = Math.max(r.top, img === keep ? crop.top : r.top);
    const bottom = Math.min(r.bottom, img === keep ? crop.bottom : r.bottom);
    panels.push(new DOMRect(r.left, top, r.width, bottom - top));
  }

  const lines = (a: HTMLAnchorElement) => {
    const range = document.createRange();
    range.selectNodeContents(a.lastChild!);
    return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
  };
  const box = (a: Element) => {
    const r = a.getBoundingClientRect();
    return { top: r.top, bottom: r.bottom };
  };

  return {
    docHeight: doc.scrollHeight,
    docWidth: doc.scrollWidth,
    winHeight: doc.clientHeight,
    winWidth: doc.clientWidth,
    textOutside: textRects(document.body)
      .filter(({ rect }) => rect.left < -0.5 || rect.right > doc.clientWidth + 0.5)
      .map(({ text }) => text),
    headlineOverPanel: textRects(document.querySelector("h1")!)
      .filter(({ rect }) => panels.some((p) => overlaps(rect, p)))
      .map(({ text }) => text),
    panelBottom: Math.min(crop.bottom, keep.getBoundingClientRect().bottom),
    windowsButton: box(windows),
    linuxButton: box(linux),
    buttonLines: [lines(windows), lines(linux)],
  };
}
