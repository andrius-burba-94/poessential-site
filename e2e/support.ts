// Shared pieces for the browser tests: the pages, window sizes, a page opener and the layout probe.
import { test as base, expect, type Locator, type Page } from "@playwright/test";

export { expect };

export const GGG_SENTENCE =
  "This product isn't affiliated with or endorsed by Grinding Gear Games in any way.";

export const PAGES = [
  { name: "the home page", path: "/", status: 200 },
  { name: "the not-found page", path: "/no-such-page/", status: 404 },
  { name: "the Features page", path: "/features/", status: 200 },
  { name: "the Download page", path: "/download/", status: 200 },
] as const;

export interface Screen {
  width: number;
  height: number;
  /** Phone emulation: touch, mobile viewport and density 3 (Firefox gets size and density only). */
  mobile?: boolean;
  dpr?: number;
}

const phone = (width: number, height: number): Screen => ({ width, height, mobile: true });

/**
 * The window sizes every sweep checks (decision 37): the edges of the home page's layout
 * (900/901 and 1000/1001 wide, 1279/1280, 600/650/700 tall), plus common and odd screens.
 */
export const SWEEP_SIZES: Screen[] = [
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
  phone(320, 640),
  phone(360, 780),
  phone(375, 667),
  phone(390, 844),
  phone(412, 915),
  phone(667, 375),
  phone(844, 390),
  phone(932, 430),
];

export const DESKTOP: Screen = { width: 1440, height: 900 };
export const PHONE: Screen = { width: 390, height: 844, mobile: true };

export const sizeName = (s: Screen) =>
  `${s.width}x${s.height}${s.mobile ? " (phone)" : ""}${s.dpr ? ` at density ${s.dpr}` : ""}`;

interface Options {
  reducedMotion?: "reduce" | "no-preference";
  javaScriptEnabled?: boolean;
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
        javaScriptEnabled: options.javaScriptEnabled ?? true,
      });
      contexts.push(context);
      return context.newPage();
    });
    for (const context of contexts) await context.close();
  },
});

/**
 * Waits until the page has its font, its visible pictures and the end of its load animation.
 * Fails at once if anything animates without end: the design allows no looping animation, and
 * waiting for one would only time out.
 */
export async function settle(page: Page) {
  await page.waitForLoadState("load");
  const endless = await page.evaluate(async () => {
    await document.fonts.ready;
    // Lazy pictures below the window load only when scrolled to (loadPictures does that), so
    // wait only for eager pictures and lazy ones already in the window.
    const inWindow = (img: HTMLImageElement) => {
      const r = img.getBoundingClientRect();
      return r.bottom > 0 && r.top < innerHeight;
    };
    const shown = [...document.images].filter(
      (img) => img.getClientRects().length > 0 && (img.loading !== "lazy" || inWindow(img)),
    );
    await Promise.all(
      shown.map((img) => (img.complete ? null : img.decode().catch(() => null))),
    );
    // "clock" is the 8-second line that moves the home page's picture on, not part of the arrival.
    const animations = document
      .getAnimations()
      .filter((a) => (a as CSSAnimation).animationName?.endsWith("clock") !== true);
    const isEndless = (a: Animation) => a.effect?.getComputedTiming().endTime === Infinity;
    await Promise.all(
      animations.filter((a) => !isEndless(a)).map((a) => a.finished.catch(() => null)),
    );
    return animations.filter(isEndless).map((a) => {
      const target = (a.effect as KeyframeEffect | null)?.target;
      const name = (a as CSSAnimation).animationName ?? a.constructor.name;
      return `${name} on <${target?.tagName.toLowerCase()} class="${target?.getAttribute("class") ?? ""}">`;
    });
  });
  expect(endless, "endless animations (the design allows none)").toEqual([]);
}

export interface ContrastProblem {
  text: string;
  ratio: number;
  needed: number;
  colour: string;
  background: string;
}

/**
 * Contrast of every piece of visible text against its background, worked out by hand because axe
 * cannot read a gradient: on the home page it marks every text node "incomplete" because of the
 * warm light. Text on the page itself is measured against both the page colour and the light at
 * its brightest (rgba(242,170,76,.26) over #0a0b0d, about rgb(70,52,29)), and the worse counts.
 * Runs inside the page, so it must stand alone.
 */
export function contrastProblems(): ContrastProblem[] {
  type RGBA = [number, number, number, number];
  const parse = (css: string): RGBA => {
    const n = css.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0, 0];
    return [n[0], n[1], n[2], n.length > 3 ? n[3] : 1];
  };
  const over = (top: RGBA, below: RGBA): RGBA => [
    top[0] * top[3] + below[0] * (1 - top[3]),
    top[1] * top[3] + below[1] * (1 - top[3]),
    top[2] * top[3] + below[2] * (1 - top[3]),
    1,
  ];
  const luminance = ([r, g, b]: RGBA) => {
    const f = (c: number) => {
      c /= 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const ratio = (a: RGBA, b: RGBA) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };
  const page = parse(getComputedStyle(document.documentElement).backgroundColor);
  // The light is on the body (home page) or drawn by a ::before (Download page).
  const lit = [document.body, ...document.body.querySelectorAll("*")].some((el) =>
    [null, "::before", "::after"].some((part) =>
      getComputedStyle(el, part).backgroundImage.includes("radial-gradient"),
    ),
  );
  const pageBackgrounds: RGBA[] = lit ? [page, over([242, 170, 76, 0.26], page)] : [page];

  /** The backgrounds behind an element: its nearest painted ancestor, else the page. */
  const backgrounds = (el: Element): RGBA[] => {
    for (let e: Element | null = el; e && e !== document.body; e = e.parentElement) {
      const bg = parse(getComputedStyle(e).backgroundColor);
      if (bg[3] > 0) return pageBackgrounds.map((p) => over(bg, p));
    }
    return pageBackgrounds;
  };

  const problems: ContrastProblem[] = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const el = node.parentElement;
    const text = node.textContent?.trim();
    if (!el || !text || el.closest("script, style, [hidden]")) continue;
    const style = getComputedStyle(el);
    if (style.visibility !== "visible" || el.getClientRects().length === 0) continue;
    const size = parseFloat(style.fontSize);
    const large = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
    const needed = large ? 3 : 4.5;
    for (const bg of backgrounds(el)) {
      const colour = over(parse(style.color), bg);
      const r = ratio(colour, bg);
      if (r < needed) {
        problems.push({
          text: text.slice(0, 30),
          ratio: Math.round(r * 100) / 100,
          needed,
          colour: style.color,
          background: `rgb(${bg.slice(0, 3).map(Math.round).join(", ")})`,
        });
        break;
      }
    }
  }
  return problems;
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
  panelTop: number;
  /** Bottom of the column holding the headline, sentence, buttons and fine print. */
  textBottom: number;
  /** The gold button: the Windows download, or on a touch phone "Send the link to my PC". */
  mainButton: { top: number; bottom: number };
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
  // The links are in the page more than once, for a computer and for a phone; only one is shown.
  const shown = (selector: string) =>
    [...document.querySelectorAll<HTMLAnchorElement>(selector)].find((a) => a.getClientRects().length > 0)!;
  const windows = shown("a[href$='.exe']");
  const linux = shown("a[href$='.AppImage']");
  // The Keep panel sits in the place every picture shares; on a phone that cuts it short.
  const crop = keep.closest("[role='tabpanel']")!.parentElement!.getBoundingClientRect();

  const textRects = (root: Element) => {
    const rects: { text: string; rect: DOMRect; unseen: boolean }[] = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!node.textContent?.trim()) continue;
      range.selectNodeContents(node);
      // On a phone the names of the tools are one line that scrolls sideways inside the page.
      const line = node.parentElement?.closest("[role='tablist']");
      let unseen = Boolean(line && line.scrollWidth > line.clientWidth);
      // Words only for screen readers are clipped to a pixel; where they would end is no matter.
      for (let e = node.parentElement; e; e = e.parentElement) if (getComputedStyle(e).clipPath !== "none") unseen = true;
      for (const rect of range.getClientRects()) {
        if (rect.width > 1) rects.push({ text: node.textContent.trim().slice(0, 30), rect, unseen });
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
      .filter(({ unseen }) => !unseen)
      .filter(({ rect }) => rect.left < -0.5 || rect.right > doc.clientWidth + 0.5)
      .map(({ text }) => text),
    headlineOverPanel: textRects(document.querySelector("h1")!)
      .filter(({ rect }) => panels.some((p) => overlaps(rect, p)))
      .map(({ text }) => text),
    panelBottom: Math.min(crop.bottom, keep.getBoundingClientRect().bottom),
    panelTop: keep.getBoundingClientRect().top,
    textBottom: document.querySelector("h1")!.parentElement!.getBoundingClientRect().bottom,
    mainButton: box(shown("a[class*='main']")),
    windowsButton: box(windows),
    linuxButton: box(linux),
    buttonLines: [lines(windows), lines(linux)],
  };
}

/**
 * Whether anything sticks out past the window's left or right edge. The page column clips
 * sideways overflow (so the Download page's light cannot scroll the page), which also means the
 * page's own width cannot show a spill: every visible box and line of text is checked instead.
 * Runs inside the page, so it must stand alone.
 */
export function measureSideways() {
  const doc = document.documentElement;
  const width = doc.clientWidth;
  const outside: string[] = [];
  // Hidden from sight: not rendered (closed fold-out, display or visibility), or inside a box clipped
  // away, as screen-reader-only labels are. Their text may lie anywhere without being seen.
  const unseen = (el: Element | null) => {
    if (!el || !el.checkVisibility({ visibilityProperty: true })) return true;
    for (let e: Element | null = el; e && e !== document.body; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.clipPath !== "none") return true;
      // Inside a line of links that scrolls sideways on its own (a phone's section links).
      if (e !== el && s.overflowX === "auto" && e.scrollWidth > e.clientWidth) return true;
      const r = e.getBoundingClientRect();
      if (s.overflow !== "visible" && (r.width <= 1 || r.height <= 1)) return true;
    }
    return false;
  };
  const range = document.createRange();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.textContent?.trim() || node.parentElement?.closest("script, style")) continue;
    if (unseen(node.parentElement)) continue;
    range.selectNodeContents(node);
    for (const r of range.getClientRects()) {
      if (r.width > 1 && (r.left < -0.5 || r.right > width + 0.5)) {
        outside.push(`text "${node.textContent.trim().slice(0, 30)}"`);
        break;
      }
    }
  }
  for (const el of document.body.querySelectorAll("a, button, summary, code, img, li, h1, h2, p")) {
    if (unseen(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width > 0 && (r.left < -0.5 || r.right > width + 0.5)) {
      outside.push(`<${el.tagName.toLowerCase()}> "${(el.textContent ?? "").trim().slice(0, 30)}"`);
    }
  }
  return { docWidth: doc.scrollWidth, winWidth: width, outside };
}

/**
 * Contrast of each element's text as painted, shadows over it included: the lightest pixel in its
 * box against the darkest. The elements must be in the window.
 */
export async function paintedContrast(page: Page, targets: Locator[]) {
  const boxes = await Promise.all(targets.map((target) => target.boundingBox()));
  const png = (await page.screenshot()).toString("base64");
  // Read on an empty page: the site's own policy would refuse the picture.
  const reader = await page.context().newPage();
  const ratios = await reader.evaluate(
    async ([data, areas]) => {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      [canvas.width, canvas.height] = [image.width, image.height];
      const context = canvas.getContext("2d")!;
      context.drawImage(image, 0, 0);
      return areas.map((box) => {
        const { data: rgba } = context.getImageData(box!.x, box!.y, box!.width, box!.height);
        let [darkest, lightest] = [1, 0];
        for (let p = 0; p < rgba.length; p += 4) {
          const [r, g, b] = [rgba[p], rgba[p + 1], rgba[p + 2]].map((c) =>
            c / 255 <= 0.03928 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4,
          );
          const light = 0.2126 * r + 0.7152 * g + 0.0722 * b;
          darkest = Math.min(darkest, light);
          lightest = Math.max(lightest, light);
        }
        return (lightest + 0.05) / (darkest + 0.05);
      });
    },
    [png, boxes] as const,
  );
  await reader.close();
  return ratios;
}

export interface LoadedPicture {
  src: string;
  /** The chosen file's own pixel width (naturalWidth of a srcset picture is density-scaled). */
  fileWidth: number;
  renderedWidth: number;
  dpr: number;
  loading: string | null;
}

/**
 * Scrolls each shown picture into view so lazy ones load, waits for it, and reports which file
 * the browser chose and how wide it is drawn. Runs inside the page, so it must stand alone.
 */
export async function loadPictures(): Promise<LoadedPicture[]> {
  const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));
  const shown = [...document.images].filter((img) => img.getClientRects().length > 0);
  const result: LoadedPicture[] = [];
  for (const img of shown) {
    img.scrollIntoView({ block: "center" });
    for (let waited = 0; !(img.complete && img.naturalWidth > 0) && waited < 10_000; waited += 50) {
      await sleep(50);
    }
    const file = new Image();
    file.src = img.currentSrc;
    await file.decode().catch(() => null);
    result.push({
      src: new URL(img.currentSrc, location.href).pathname,
      fileWidth: file.naturalWidth,
      renderedWidth: img.getBoundingClientRect().width,
      dpr: devicePixelRatio,
      loading: img.getAttribute("loading"),
    });
  }
  scrollTo(0, 0);
  return result;
}

/** Waits until the page's scripts run: only then does Home show Pause, and Download its Copy buttons. */
export const scriptsStarted = (page: Page) =>
  expect(page.locator("[class*='pause'], #check-file button").first()).not.toHaveAttribute("hidden");

/** The Download page's fold-out that holds the element with this id (decision 64). */
export const foldOut = (page: Page, id: string) => page.locator("details", { has: page.locator(`#${id}`) });
