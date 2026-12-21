import { DESKTOP, GGG_SENTENCE, PAGES, expect, settle, test } from "./support";

for (const { name, path, status } of PAGES) {
  test(`${name} answers ${status}, is in English, has one h1 and the Grinding Gear Games sentence`, async ({
    pageAt,
  }) => {
    const page = await pageAt(DESKTOP);
    const response = await page.goto(path);
    expect(response?.status()).toBe(status);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("footer p").filter({ hasText: GGG_SENTENCE })).toHaveText(
      GGG_SENTENCE,
    );
  });

  test(`${name} logs no console errors, has no failed requests and asks no other host`, async ({
    pageAt,
    baseURL,
  }) => {
    const page = await pageAt(DESKTOP);
    const documentURL = new URL(path, baseURL).href;
    const origin = new URL(baseURL!).origin;
    const errors: string[] = [];
    const failed: string[] = [];
    const foreign: string[] = [];

    page.on("console", (message) => {
      if (message.type() !== "error") return;
      // The not-found page is itself a 404 document, and some browsers log that. Expected.
      if (status === 404 && message.location().url === documentURL && /404/.test(message.text())) {
        return;
      }
      errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("requestfailed", (request) =>
      failed.push(`${request.url()} (${request.failure()?.errorText})`),
    );
    page.on("response", (response) => {
      if (response.status() >= 400 && response.url() !== documentURL) {
        failed.push(`${response.url()} (${response.status()})`);
      }
    });
    page.on("request", (request) => {
      const url = new URL(request.url());
      if (/^https?:$/.test(url.protocol) && url.origin !== origin) foreign.push(request.url());
    });

    await page.goto(path, { waitUntil: "networkidle" });
    await settle(page);

    expect.soft(errors, "console errors").toEqual([]);
    expect.soft(failed, "failed requests").toEqual([]);
    expect.soft(foreign, "requests to other hosts").toEqual([]);
  });
}
