// The Download page (decisions 38 to 44, 60 and 64): what it promises about the files, its fold-outs, and the
// links that lead to it. The checks every page gets (status, console, keyboard order, axe,
// contrast) come from PAGES in support.ts.
import { existsSync, readFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { DESKTOP, PHONE, expect, foldOut, scriptsStarted, settle, sizeName, test } from "./support";

const APP_REPO = "https://github.com/andrius-burba-94/PoEssential";
const FILES = { windows: "PoEssential-Setup.exe", linux: "PoEssential-x86_64.AppImage" };

/** data/release.json, written by "npm run release-data" before the build. */
function releaseData() {
  const file = new URL("../data/release.json", import.meta.url);
  if (!existsSync(file)) {
    throw new Error(
      "data/release.json is missing. Run the tests on the build it was made with: locally after " +
        '"npm run build"; on CI the browser job must receive it with the built site.',
    );
  }
  const raw = JSON.parse(readFileSync(file, "utf8")) as {
    tag_name: string;
    assets: { name: string; size: number; digest: string }[];
  };
  const asset = (name: string) => raw.assets.find((a) => a.name === name)!;
  return {
    tag: raw.tag_name,
    windows: asset(FILES.windows),
    linux: asset(FILES.linux),
  };
}

const sha = (digest: string) => digest.replace(/^sha256:/, "");

async function openDownload(page: Page) {
  await page.goto("/download/");
  await settle(page);
  await scriptsStarted(page);
}

/** The text of the page outside the "Check the file" fold-out. */
const textOutsideFoldOut = (page: Page) =>
  page.evaluate(() => {
    const copy = document.body.cloneNode(true) as HTMLElement;
    copy.querySelector("#check-file")!.closest("details")!.remove();
    copy.querySelectorAll("script, style").forEach((el) => el.remove());
    return copy.textContent ?? "";
  });

for (const screen of [
  { width: 390, height: 844, mobile: true },
  { width: 360, height: 780, mobile: true },
]) {
  test(`on a ${sizeName(screen)} both Download page buttons are on the first screen`, async ({
    pageAt,
  }) => {
    const page = await pageAt(screen);
    await openDownload(page);
    for (const name of ["Download for Windows", "Download for Linux"]) {
      const box = (await page.getByRole("link", { name }).boundingBox())!;
      expect(box.y, `top of ${name}`).toBeGreaterThanOrEqual(0);
      expect(box.y + box.height, `bottom of ${name}`).toBeLessThanOrEqual(screen.height);
    }
  });
}

test("the Download page's buttons link to the release files for the version it shows", async ({
  pageAt,
}) => {
  const page = await pageAt(DESKTOP);
  await openDownload(page);
  const version = /Version (\d+\.\d+\.\d+) ·/.exec(await page.locator("main").innerText())?.[1];
  expect(version, "the page shows a version").toBeTruthy();
  await expect(page.getByRole("link", { name: "Download for Windows" })).toHaveAttribute(
    "href",
    `${APP_REPO}/releases/download/v${version}/${FILES.windows}`,
  );
  await expect(page.getByRole("link", { name: "Download for Linux" })).toHaveAttribute(
    "href",
    `${APP_REPO}/releases/download/v${version}/${FILES.linux}`,
  );
  expect(`v${version}`, "the version is the release data's").toBe(releaseData().tag);
});

test("the Download page shows each file's size as the release data's bytes in whole MB", async ({
  pageAt,
}) => {
  const page = await pageAt(DESKTOP);
  await openDownload(page);
  const release = releaseData();
  for (const [platform, name] of [
    ["windows", "Download for Windows"],
    ["linux", "Download for Linux"],
  ] as const) {
    const mb = Math.round(release[platform].size / 1048576);
    const line = page.getByRole("link", { name }).locator("xpath=following-sibling::p");
    await expect(line, `${name} size`).toHaveText(new RegExp(` · ${mb} MB$`));
  }
});

test("the checksums in 'Check the file' are the release digests, Windows in capitals and Linux in lower case", async ({
  pageAt,
}) => {
  const page = await pageAt(DESKTOP);
  await openDownload(page);
  const release = releaseData();
  const check = foldOut(page, "check-file");
  await check.locator("summary").click();
  const hashes = await check
    .locator("code")
    .evaluateAll((codes) =>
      codes.map((c) => c.textContent ?? "").filter((t) => /^[0-9a-f]{64}$/i.test(t)),
    );
  expect(hashes).toEqual([sha(release.windows.digest).toUpperCase(), sha(release.linux.digest)]);
});

test('no SHA-256 checksum appears on the Download page outside "Check the file" (decision 41)', async ({
  pageAt,
}) => {
  const page = await pageAt(DESKTOP);
  await openDownload(page);
  const release = releaseData();
  const outside = (await textOutsideFoldOut(page)).toLowerCase();
  expect(outside, 'the words "SHA-256"').not.toContain("sha-256");
  // Only the hex digits, so a checksum split into groups, spaced or in capitals still shows.
  const digits = outside.replace(/[^0-9a-f]/g, "");
  for (const digest of [release.windows.digest, release.linux.digest]) {
    const hash = sha(digest);
    const runs = [];
    for (let i = 0; i + 16 <= hash.length; i++) {
      if (digits.includes(hash.slice(i, i + 16))) runs.push(hash.slice(i, i + 16));
    }
    expect(runs, `16-character runs of ${hash} outside the fold-out`).toEqual([]);
  }
});

test("with JavaScript turned off, the Download page shows no Copy buttons but still shows both checksums", async ({
  pageAt,
}) => {
  const page = await pageAt(DESKTOP, { javaScriptEnabled: false });
  await page.goto("/download/");
  const check = foldOut(page, "check-file");
  await check.locator("summary").click();
  await expect(check).toHaveAttribute("open");
  await expect(page.getByRole("button", { name: /copy/i })).toHaveCount(0);
  await expect(check.locator("button")).toHaveCount(2); // in the page, but hidden
  for (const button of await check.locator("button").all()) await expect(button).toBeHidden();
  await expect(check.locator("code").filter({ hasText: /^[0-9a-fA-F]{64}$/ })).toHaveCount(2);
});

for (const [link, id, words] of [
  ["what to click", "windows-warning", "Windows protected your PC"],
  ["Is it allowed?", "allowed", "is for Grinding Gear Games to say"],
] as const) {
  test(`the home page's "${link}" leads to its answer on the Download page`, async ({ pageAt }) => {
    const page = await pageAt(DESKTOP);
    await page.goto("/");
    await page.getByRole("link", { name: link }).click();
    await expect(page).toHaveURL(new RegExp(`/download/#${id}$`));
    await expect(page.locator(`#${id}`)).toContainText(words);
    await expect(page.locator(`#${id}`)).toBeInViewport();
  });
}

test("the Download page starts with every answer folded away, and what to click when Windows warns in view", async ({
  pageAt,
}) => {
  const page = await pageAt(DESKTOP);
  await openDownload(page);
  await expect(page.locator("details")).toHaveCount(8);
  await expect(page.locator("details[open]")).toHaveCount(0);
  await expect(page.getByText("Run anyway", { exact: true })).toBeVisible();
});

for (const [link, id] of [
  ["here's why", "unsigned"],
  ["what Linux needs", "needs"],
] as const) {
  test(`"${link}" in the install steps opens its answer, on a computer and a phone`, async ({ pageAt }) => {
    for (const screen of [DESKTOP, PHONE]) {
      const page = await pageAt(screen);
      await openDownload(page);
      await page.getByRole("link", { name: link }).click();
      await expect(foldOut(page, id)).toHaveAttribute("open");
      // The question above it too, so it is clear what is being answered.
      await expect(foldOut(page, id).locator("summary")).toBeInViewport({ ratio: 1 });
      await expect(page.locator(`#${id} p`).first()).toBeInViewport({ ratio: 1 });
    }
  });
}

test('"check it", inside another answer, opens "Check the file" and shows the steps', async ({ pageAt }) => {
  const page = await pageAt(DESKTOP);
  await openDownload(page);
  await foldOut(page, "unsigned").locator("summary").click();
  await page.getByRole("link", { name: "check it" }).click();
  await expect(foldOut(page, "check-file")).toHaveAttribute("open");
  await expect(page.locator("#check-file p").first()).toBeInViewport({ ratio: 1 });
});

test("a link into a fold-out opens it in browsers that don't do so by themselves", async ({ pageAt }) => {
  const page = await pageAt(DESKTOP, { reducedMotion: "reduce" });
  await openDownload(page);
  // Changing the address this way opens nothing in any browser, so only the page's own script is left.
  // It doesn't set :target either, which a real link does to skip the opening motion; hence "reduce".
  await page.evaluate(() => {
    history.replaceState(null, "", "#allowed");
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  });
  await expect(foldOut(page, "allowed")).toHaveAttribute("open");
  await expect(page.locator("#allowed p").first()).toBeInViewport();
});

/** Answers the downloads here, so a test run never touches the release files (and their counts). */
const holdDownloads = (page: Page) =>
  page.context().route("**/releases/download/**", (route) => route.fulfill({ status: 204 }));

for (const screen of [{ width: 1280, height: 600 }, { width: 768, height: 1024 }, { width: 400, height: 800 }]) {
  test(`at ${sizeName(screen)} what comes next after a press stays clear of the line under it`, async ({ pageAt }) => {
    const page = await pageAt(screen);
    await holdDownloads(page);
    await openDownload(page);
    await page.getByRole("link", { name: "Download for Windows" }).click();
    const next = (await page.getByText("If Windows warns you").filter({ visible: true }).boundingBox())!;
    const row = (await page.locator("main > div").nth(1).boundingBox())!;
    expect(next.y + next.height + 8, "bottom of the words").toBeLessThanOrEqual(row.y);
  });
}

test("pressing a download button says what comes next, on both pages", async ({ pageAt }) => {
  const page = await pageAt(DESKTOP);
  await holdDownloads(page);
  await openDownload(page);
  const button = page.getByRole("link", { name: "Download for Windows" });
  const before = await button.boundingBox();
  await button.click();
  const next = page.getByText("If Windows warns you, click More info, then Run anyway.").filter({ visible: true });
  await expect(next).toBeInViewport();
  await page.mouse.move(2, 2);
  await expect.poll(() => button.boundingBox(), "the buttons stay put").toEqual(before);
  await page.goto("/");
  await settle(page);
  await scriptsStarted(page);
  await page.getByRole("link", { name: "Download for Linux" }).click();
  await page.getByRole("link", { name: "All the steps" }).click();
  await expect(page).toHaveURL(/\/download\/#install-linux$/);
});

test("a refused copy says so and leaves the checksum to select", async ({ pageAt }) => {
  const page = await pageAt(DESKTOP);
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: () => Promise.reject(new Error("refused")) },
    }),
  );
  await openDownload(page);
  await foldOut(page, "check-file").locator("summary").click();
  await page.getByRole("button", { name: "Copy Windows checksum" }).click();
  await expect(page.getByText("Couldn't copy. Select the text instead.")).toBeVisible();
});

test('the footer\'s "Privacy and contact" link opens the privacy and contact notes, and Tab goes on from there', async ({
  pageAt,
  browserName,
}) => {
  const page = await pageAt(DESKTOP);
  await page.goto("/");
  await page.getByRole("link", { name: "Privacy and contact" }).click();
  await expect(page).toHaveURL(/\/download\/#privacy$/);
  const notes = page.locator("#privacy");
  await expect(notes.getByRole("heading", { name: "Privacy" })).toBeVisible();
  await expect(notes.getByRole("heading", { name: "Contact" })).toBeVisible();
  await expect(notes).toBeInViewport();
  // Not in WebKit on Windows, whose Tab skips links (see keyboard.spec.ts).
  if (browserName === "webkit" && !process.env.CI) return;
  await page.keyboard.press("Tab");
  await expect(page.locator("a:focus")).toHaveText("Open an issue");
});

test("the top bar marks Download as the current page on the Download page, and nothing on the home page", async ({
  pageAt,
}) => {
  const page = await pageAt(DESKTOP);
  const nav = page.getByRole("navigation", { name: "Main" });
  const colour = (name: string) =>
    nav.getByRole("link", { name, exact: true }).evaluate((a) => getComputedStyle(a).color);

  await openDownload(page);
  await expect(nav.locator("[aria-current]")).toHaveCount(1);
  await expect(nav.getByRole("link", { name: "Download", exact: true })).toHaveAttribute(
    "aria-current",
    "page",
  );
  expect(await colour("Download"), "the current link looks different").not.toBe(
    await colour("Features"),
  );

  await page.goto("/");
  await expect(nav.locator("[aria-current]")).toHaveCount(0);
});
