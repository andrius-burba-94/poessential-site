// Captures the app's in-game panel at high resolution, so the website never has to enlarge a
// screenshot. This is how design/assets/panel-keep.webp and panel-skip.webp were made.
//
// The app repository ships a design preview that serves its real interface with sample data:
//
//   git clone https://github.com/andrius-burba-94/PoEssential.git
//   cd PoEssential/overlay
//   PORT=5199 node scripts/serve-renderer.mjs      (no install needed for the overlay page)
//
// Read that script before you run it. It is a small static server bound to 127.0.0.1. For pages
// that show item pictures (settings, item targets) it fetches them from the games' image servers,
// as the app itself does; the overlay page used here does not.
//
// Then, in another terminal, with Chrome installed:
//
//   npm install --no-save puppeteer-core@26.1.0
//   node capture-panels.mjs <output folder> [scale] [port]
//
// It writes panel-keep.png and panel-skip.png. Convert them to WebP (quality about 92) and to the
// one-times and two-times sizes for srcset.
//
// Other pages of the preview can be captured the same way: /settings.html, /tree.html,
// /gap.html, /patch.html. Check the preview's sample data still suits the caption on the site:
// the panels show sample items, and the page says so.

import puppeteer from "puppeteer-core";
import { existsSync } from "node:fs";

const out = process.argv[2];
const scale = Number(process.argv[3]) || 3;
const port = Number(process.argv[4]) || 5199;
if (!out) {
  console.error("Usage: node capture-panels.mjs <output folder> [scale] [port]");
  process.exit(1);
}

const candidates = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
].filter(Boolean);
const executablePath = candidates.find((p) => existsSync(p));
if (!executablePath) {
  console.error("Chrome not found. Set CHROME_PATH to its executable.");
  process.exit(1);
}

const browser = await puppeteer.launch({ executablePath, headless: true, args: ["--hide-scrollbars"] });
const page = await browser.newPage();
await page.setViewport({ width: 600, height: 1200, deviceScaleFactor: scale });

for (const which of ["keep", "skip"]) {
  await page.goto(`http://127.0.0.1:${port}/overlay.html?case=${which}`, { waitUntil: "networkidle0" });
  await page.evaluate(() => document.fonts.ready);
  await new Promise((resolve) => setTimeout(resolve, 600));
  const panel = await page.$(".panel");
  if (!panel) throw new Error(`No .panel element for case=${which}. Has the app's overlay markup changed?`);
  const box = await panel.boundingBox();
  await panel.screenshot({ path: `${out}/panel-${which}.png` });
  console.log(`${which}: ${Math.round(box.width)}x${Math.round(box.height)} CSS pixels at ${scale}x`);
}

await browser.close();
