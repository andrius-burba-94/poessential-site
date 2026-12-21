// The Download page (decisions 38 to 44): what it promises about the files, its fold-out, and the
// links that lead to it. The checks every page gets (status, console, keyboard order, axe,
// contrast) come from PAGES in support.ts.
import { existsSync, readFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { DESKTOP, expect, settle, sizeName, test } from "./support";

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
}

/** The text of the page outside the "Check the file" fold-out. */
const textOutsideFoldOut = (page: Page) =>
  page.evaluate(() => {
    const copy = document.body.cloneNode(true) as HTMLElement;
    copy.querySelectorAll("details, script, style").forEach((el) => el.remove());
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
    for (const name of ["Download for Windows", "Linux AppImage"]) {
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
  await expect(page.getByRole("link", { name: "Linux AppImage" })).toHaveAttribute(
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
    ["linux", "Linux AppImage"],
  ] as const) {
    const mb = Math.round(release[platform].size / 1048576);
    // The size is the line beside (or under) the button, in the same section.
    const section = page.locator("section").filter({ has: page.getByRole("link", { name }) });
    await expect(section.getByText(/^\d+ MB$/), `${name} size`).toHaveText(`${mb} MB`);
  }
});

test("the fold-out's checksums are the release digests, Windows in capitals and Linux in lower case", async ({
  pageAt,
}) => {
  const page = await pageAt(DESKTOP);
  await openDownload(page);
  const release = releaseData();
  await page.locator("summary").click();
  const hashes = await page
    .locator("details code")
    .evaluateAll((codes) =>
      codes.map((c) => c.textContent ?? "").filter((t) => /^[0-9a-f]{64}$/i.test(t)),
    );
  expect(hashes).toEqual([sha(release.windows.digest).toUpperCase(), sha(release.linux.digest)]);
});

test("no SHA-256 checksum appears on the Download page outside the fold-out (decision 41)", async ({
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
  await page.locator("summary").click();
  await expect(page.locator("details")).toHaveAttribute("open");
  await expect(page.getByRole("button", { name: /copy/i })).toHaveCount(0);
  await expect(page.locator("details button")).toHaveCount(2); // in the page, but hidden
  for (const button of await page.locator("details button").all()) await expect(button).toBeHidden();
  await expect(page.locator("details code").filter({ hasText: /^[0-9a-fA-F]{64}$/ })).toHaveCount(2);
});

test('the home page\'s "here\'s why" link leads to the Windows warning step on the Download page', async ({
  pageAt,
}) => {
  const page = await pageAt(DESKTOP);
  await page.goto("/");
  await page.getByRole("link", { name: "here's why" }).click();
  await expect(page).toHaveURL(/\/download\/#windows-warning$/);
  await expect(page.locator("#windows-warning")).toContainText("Windows protected your PC");
  await expect(page.locator("#windows-warning")).toBeInViewport();
});

test('the footer\'s "Privacy and contact" link leads to the privacy and contact notes', async ({
  pageAt,
}) => {
  const page = await pageAt(DESKTOP);
  await page.goto("/");
  await page.getByRole("link", { name: "Privacy and contact" }).click();
  await expect(page).toHaveURL(/\/download\/#privacy$/);
  const notes = page.locator("#privacy");
  await expect(notes.getByRole("heading", { name: "Privacy" })).toBeVisible();
  await expect(notes.getByRole("heading", { name: "Contact" })).toBeVisible();
  await expect(notes).toBeInViewport();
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
