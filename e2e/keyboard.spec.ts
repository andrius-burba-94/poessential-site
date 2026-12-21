import { OUTSIDE, expectGoldRing, focused, markStops } from "./focus";
import { DESKTOP, PAGES, PHONE, expect, settle, sizeName, test } from "./support";

for (const { name, path } of PAGES) {
  for (const screen of [DESKTOP, PHONE]) {
    test(`on ${name} at ${sizeName(screen)}, Tab follows the visual order, shows a gold ring and never traps focus`, async ({
      pageAt,
      browserName,
    }) => {
      const page = await pageAt(screen);
      await page.goto(path);
      await settle(page);
      const { documentOrder, visualOrder, positiveTabindex } = await page.evaluate(markStops);
      expect(visualOrder.length).toBeGreaterThan(0);
      expect(positiveTabindex, "no element reorders Tab with a positive tabindex").toEqual([]);

      await page.keyboard.press("Tab");
      const first = await focused(page);

      // Locally WebKit's first Tab skips the links: it lands outside the page, or on the first
      // button or fold-out.
      if (browserName === "webkit" && first.label !== visualOrder[0] && !process.env.CI) {
        // Playwright's WebKit on Windows skips links on Tab, as Safari on macOS does unless
        // "Press Tab to highlight each item" is on. On CI (Linux) the real Tab check runs.
        // Locally, Tab order without positive tabindex is document order, so check that instead,
        // and check each ring after a real key press. Focus from script does not scroll the way
        // Tab does, so position is not checked here.
        test.info().annotations.push({
          type: "webkit-tab",
          description:
            "Tab does not reach links in this WebKit build; checked document order and focus rings instead.",
        });
        expect(documentOrder, "document order equals visual order").toEqual(visualOrder);
        for (let i = 0; i < documentOrder.length; i++) {
          await page.keyboard.press("Shift");
          await page.locator(`[data-e2e-stop="${i}"]`).focus();
          expectGoldRing(await focused(page), { scrolled: false });
        }
        return;
      }

      const forward = [first];
      for (let i = 0; i < visualOrder.length; i++) {
        await page.keyboard.press("Tab");
        forward.push(await focused(page));
      }
      expect(forward.map((s) => s.label), "Tab visits the links in visual order, then leaves").toEqual([
        ...visualOrder,
        OUTSIDE,
      ]);
      for (const stop of forward.slice(0, -1)) expectGoldRing(stop);

      const backward = [];
      for (let i = 0; i < visualOrder.length; i++) {
        await page.keyboard.press("Shift+Tab");
        backward.push((await focused(page)).label);
      }
      expect(backward, "Shift+Tab walks back through the same links").toEqual(
        [...visualOrder].reverse(),
      );
    });
  }
}

test('on the Download page the fold-out opens with Enter, Tab then follows the visual order through both Copy buttons, and Copy says "copied" politely', async ({
  pageAt,
  browserName,
}) => {
  const page = await pageAt(DESKTOP);
  // Chromium needs leave to write to the clipboard; Firefox and WebKit allow it on a key press.
  if (browserName === "chromium") {
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  }
  await page.goto("/download/");
  await settle(page);

  // Tab to the fold-out's summary and open it with Enter.
  let label = "";
  for (let i = 0; i < 40 && !label.startsWith("Check the file"); i++) {
    await page.keyboard.press("Tab");
    label = await page.evaluate(() => document.activeElement?.textContent?.trim() ?? "");
  }
  expect(label, "Tab reaches the fold-out").toMatch(/^Check the file/);
  await page.keyboard.press("Enter");
  await expect(page.locator("details"), "Enter opens the fold-out").toHaveAttribute("open");

  // With it open, Tab goes on through the stops that follow it on screen.
  const { visualOrder } = await page.evaluate(markStops);
  let expected = visualOrder.slice(visualOrder.findIndex((l) => l.startsWith("Check the file")) + 1);
  if (browserName === "webkit" && !process.env.CI) {
    // Playwright's WebKit on Windows skips links on Tab (see the test above); buttons still count.
    test.info().annotations.push({ type: "webkit-tab", description: "Links left out of the order." });
    const links = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>("a[href]")].map((a) => a.dataset.e2eLabel),
    );
    expected = expected.filter((l) => !links.includes(l));
  }
  expect(expected.slice(0, 2)).toEqual(["Copy Windows checksum", "Copy Linux checksum"]);
  const after = [];
  for (let i = 0; i < expected.length; i++) {
    await page.keyboard.press("Tab");
    const stop = await focused(page);
    if (stop.label.startsWith("Copy")) expectGoldRing(stop);
    after.push(stop.label);
  }
  expect(after, "Tab after the fold-out follows the visual order").toEqual(expected);

  // Back to the first Copy button; Enter copies and a polite status says so.
  for (let i = 0; i < expected.length - 1; i++) await page.keyboard.press("Shift+Tab");
  expect((await focused(page)).label).toBe("Copy Windows checksum");
  await page.keyboard.press("Enter");
  const status = page.locator("details [role='status']").first();
  await expect(status).toHaveText("Windows checksum copied");
  // role=status is polite unless aria-live says otherwise.
  expect(await status.getAttribute("aria-live"), "no aria-live overriding polite").toBeNull();
  // The checksums as shown: Windows first, then Linux (download.spec.ts ties them to the release).
  const [windowsHash, linuxHash] = await page
    .locator("details code")
    .evaluateAll((codes) =>
      codes.map((c) => c.textContent ?? "").filter((t) => /^[0-9a-f]{64}$/i.test(t)),
    );
  // Only Chromium lets a test read the clipboard back.
  const clipboard = () => page.evaluate(() => navigator.clipboard.readText());
  if (browserName === "chromium") expect(await clipboard(), "Windows Copy").toBe(windowsHash);

  await page.keyboard.press("Tab");
  expect((await focused(page)).label).toBe("Copy Linux checksum");
  await page.keyboard.press("Enter");
  await expect(page.locator("details [role='status']").nth(1)).toHaveText("Linux checksum copied");
  if (browserName === "chromium") expect(await clipboard(), "Linux Copy").toBe(linuxHash);
});
