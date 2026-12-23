// On a touch phone the main button sends the site's address to a computer, because the app runs
// there (decision 61). Chromium and WebKit only: Playwright has no touch phone for Firefox.
import { PHONE, expect, scriptsStarted, settle, test } from "./support";

test.skip(({ browserName }) => browserName === "firefox", "no touch phone in Playwright's Firefox");

for (const path of ["/", "/download/"]) {
  test(`on ${path} the phone's share menu opens with the site's address`, async ({ pageAt }) => {
    const page = await pageAt(PHONE);
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "share", {
        configurable: true,
        value: async (data: ShareData) => void Object.assign(window, { shared: data }),
      });
    });
    await page.goto(path);
    await settle(page);
    await scriptsStarted(page);
    await page.getByRole("link", { name: "Send the link to my PC" }).click();
    expect(await page.evaluate(() => (window as unknown as { shared: ShareData }).shared)).toEqual({
      title: "PoEssential",
      url: "https://poessential.com/",
    });
    await expect(page.getByText("Sent? Open the link on your PC to download.")).toBeVisible();
    for (const name of [/^Download for Windows/, /^Download for Linux/]) {
      await expect(page.getByRole("link", { name })).toBeVisible();
    }
  });
}

// What a phone's browser may do with the button, and what the page then says. "Other" is a browser
// inside another app that offers sharing and refuses it.
const COPIED = "Link copied. Paste it in a message to yourself.";
const ANSWERS: [name: string, share: string | null, copy: boolean, note: string][] = [
  ["there is no share menu", null, true, COPIED],
  ["sharing is refused", "NotAllowedError", true, COPIED],
  ["sharing and copying are both refused", "NotAllowedError", false, "Couldn't share it. The address is poessential.com"],
  ["the visitor closes the share menu", "AbortError", true, "Or open poessential.com on your Windows or Linux PC."],
];
for (const [name, share, copy, note] of ANSWERS) {
  test(`when ${name}, the phone button says what to do`, async ({ pageAt }) => {
    const page = await pageAt(PHONE);
    await page.addInitScript(
      ([error, allowed]) => {
        Object.defineProperty(navigator, "share", {
          configurable: true,
          value: error ? () => Promise.reject(new DOMException("", error as string)) : undefined,
        });
        Object.defineProperty(navigator, "clipboard", {
          configurable: true,
          value: {
            writeText: async (text: string) => {
              if (!allowed) throw new Error("refused");
              Object.assign(window, { copied: text });
            },
          },
        });
      },
      [share, copy] as const,
    );
    await page.goto("/");
    await settle(page);
    await scriptsStarted(page);
    await page.getByRole("link", { name: "Send the link to my PC" }).click();
    await expect(page.locator("[class*='sendNote']").filter({ visible: true })).toHaveText(note);
    if (note === COPIED) {
      expect(await page.evaluate(() => (window as unknown as { copied: string }).copied)).toBe(
        "https://poessential.com/",
      );
    }
  });
}

for (const path of ["/", "/download/"]) {
  test(`on ${path} a phone shows what comes next after a download is pressed, on the first screen`, async ({ pageAt }) => {
    // The last one is a phone whose browser shows its bars.
    for (const screen of [PHONE, { width: 360, height: 780, mobile: true }, { width: 390, height: 664, mobile: true }]) {
      const page = await pageAt(screen);
      // Answered here, so a test run never touches the release files (and their download counts).
      await page.context().route("**/releases/download/**", (route) => route.fulfill({ status: 204 }));
      await page.goto(path);
      await settle(page);
      await scriptsStarted(page);
      await page.getByRole("link", { name: /^Download for Windows/ }).click();
      for (const words of [/^If Windows warns you/, "All the steps"]) {
        await expect(page.getByText(words).filter({ visible: true })).toBeInViewport({ ratio: 1 });
      }
    }
  });
}

test("on a computer the phone button is not shown", async ({ pageAt }) => {
  const page = await pageAt({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Send the link to my PC" })).toHaveCount(0);
});
