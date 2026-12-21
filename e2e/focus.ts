// Keyboard helpers shared by the keyboard tests: which elements take focus, in what order they
// appear on screen, and what the focused one looks like.
import type { Page } from "@playwright/test";
import { expect } from "./support";

export const GOLD = "rgb(242, 196, 106)";
export const OUTSIDE = "(focus left the page)";

/**
 * Marks every focusable element and returns their labels in document order and in visual order
 * (row by row from the top, left to right within a row), plus any positive tabindex.
 */
export function markStops() {
  const stops = [
    ...document.querySelectorAll<HTMLElement>(
      "a[href], button, input, select, textarea, summary, [tabindex]",
    ),
    // checkVisibility, not just a box: inside a closed fold-out Chromium keeps boxes for the
    // hidden content (content-visibility), though Tab rightly skips it.
  ].filter((el) => el.tabIndex >= 0 && el.getClientRects().length > 0 && el.checkVisibility());
  const items = stops.map((el, i) => {
    const label = (el.textContent || el.getAttribute("aria-label") || el.tagName).trim();
    el.dataset.e2eStop = String(i);
    el.dataset.e2eLabel = label;
    const first = el.getClientRects()[0];
    return { label, top: first.top + scrollY, bottom: first.bottom + scrollY, left: first.left };
  });
  const rows: { bottom: number; items: typeof items }[] = [];
  for (const item of [...items].sort((a, b) => a.top - b.top || a.left - b.left)) {
    const row = rows.at(-1);
    if (row && item.top < row.bottom - 2) {
      row.items.push(item);
      row.bottom = Math.max(row.bottom, item.bottom);
    } else {
      rows.push({ bottom: item.bottom, items: [item] });
    }
  }
  return {
    documentOrder: items.map((item) => item.label),
    visualOrder: rows.flatMap((row) => row.items.sort((a, b) => a.left - b.left)).map((i) => i.label),
    positiveTabindex: stops.filter((el) => el.tabIndex > 0).map((el) => el.outerHTML.slice(0, 80)),
  };
}

/** What has focus now, and how its focus ring looks, once any scroll to it has finished. */
export async function focused(page: Page) {
  return page.evaluate(async (outside) => {
    // WebKit scrolls a newly focused element into view a moment after focus moves, not at once
    // as Chromium does, so measuring straight away reads the old scroll position. Wait for the
    // scroll position to hold still for two frames (at most about a second).
    const frame = () => new Promise((done) => requestAnimationFrame(done));
    let last = "";
    for (let i = 0, still = 0; i < 60 && still < 2; i++) {
      await frame();
      const now = `${scrollX},${scrollY}`;
      still = now === last ? still + 1 : 0;
      last = now;
    }
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body || el === document.documentElement) return { label: outside };
    const style = getComputedStyle(el);
    const box = el.getBoundingClientRect();
    return {
      label: el.dataset.e2eLabel ?? `unlisted <${el.tagName.toLowerCase()}>`,
      ring: {
        focusVisible: el.matches(":focus-visible"),
        style: style.outlineStyle,
        width: parseFloat(style.outlineWidth),
        color: style.outlineColor,
        // At least partly in the window (WCAG 2.4.11). Firefox leaves a partly visible link where
        // it is rather than scrolling it fully into view.
        inView: box.bottom > 0 && box.top < innerHeight && box.right > 0 && box.left < innerWidth,
      },
    };
  }, OUTSIDE);
}

export function expectGoldRing(stop: Awaited<ReturnType<typeof focused>>, { scrolled = true } = {}) {
  const ring = stop.ring;
  expect.soft(ring?.focusVisible, `"${stop.label}" matches :focus-visible`).toBe(true);
  expect.soft(ring?.style, `"${stop.label}" has a solid ring`).toBe("solid");
  expect.soft(ring?.width, `"${stop.label}" ring is at least 3px`).toBeGreaterThanOrEqual(3);
  expect.soft(ring?.color, `"${stop.label}" ring is gold`).toBe(GOLD);
  if (scrolled) {
    expect.soft(ring?.inView, `"${stop.label}" is in the window when focused`).toBe(true);
  }
}
