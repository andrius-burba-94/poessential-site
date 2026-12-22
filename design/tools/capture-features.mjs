// Captures the app's own windows for the Features page at three times normal size, each cropped to
// what the page says about it, plus a tighter crop for phones (the "-phone" files) at four times
// size, so a 3x phone up to 430px wide never gets a picture smaller than its slot. This is how the
// masters behind public/images/features/ were made, so the site never enlarges a screenshot.
//
// The app repository ships a design preview that serves its real interface with sample data:
//
//   git clone https://github.com/andrius-burba-94/PoEssential.git
//   cd PoEssential/overlay
//   PORT=5199 node scripts/serve-renderer.mjs
//
// Read that script before you run it. It is a small static server bound to 127.0.0.1. For pages
// that show item pictures (the main window, item targets) it fetches them from the games' image
// servers, as the app itself does.
//
// Then, in another terminal, with Chrome installed:
//
//   npm install --no-save puppeteer-core@26.1.0
//   node capture-features.mjs <output folder> [port] [phone scale] [name,name...]
//
// Port: the preview's, 5199 by default. Phone scale: the device scale of the "-phone" crops, 4 by
// default (the rest are always at 3). The crops are re-drawn at that scale, not enlarged.
//
// Names: item-check, main-window, item-targets, passive-tree, guide-gap, patch-impact,
// loot-filter. It writes PNG files; convert them to WebP at the widths the page's srcset lists,
// downscaling only (see the Pictures section of docs/DESIGN.md).
//
// The preview's sample guide is titled after a real guide author. The site names no creator
// (decision 47), so this tool renames the sample guide in flight, while the preview serves it:
// the title becomes the build's name and the author "Sample author". The app repository is not
// touched. If the sample title changes shape, the tool stops rather than capture a name.
//
// The preview's passive tree is made up; the page's caption says so. Check that the captions and
// alt texts on the page still describe the new pictures.

import puppeteer from "puppeteer-core";
import { existsSync } from "node:fs";

const [out, portArg, phoneScaleArg, only] = process.argv.slice(2);
if (!out) {
  console.error("Usage: node capture-features.mjs <output folder> [port] [phone scale] [name,name...]");
  process.exit(1);
}
const base = `http://127.0.0.1:${Number(portArg) || 5199}/`;
const SCALE = 3;
const PHONE_SCALE = Number(phoneScaleArg) || 4;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const executablePath = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
]
  .filter(Boolean)
  .find((p) => existsSync(p));
if (!executablePath) {
  console.error("Chrome not found. Set CHROME_PATH to its executable.");
  process.exit(1);
}

/** The sample guide's title, "[1.0] Author Build (Author)", becomes "Build"; the author, "Sample author". */
function neutralTitle(body) {
  const title = /\[[\d.]+\] (\S+) (.+?) \(\1\)/.exec(body);
  if (!title) throw new Error("The preview's sample guide title has changed shape: check it names no creator, then update neutralTitle().");
  const [whole, author, build] = title;
  const result = body.replaceAll(whole, build).replaceAll(whole.slice(0, whole.lastIndexOf(" (")), build).replaceAll(author, "Sample author");
  if (result.includes(author)) throw new Error("The sample guide still names its author.");
  return result;
}

async function open(page, path, w, h) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: SCALE });
  await page.setRequestInterception(true);
  page.on("request", async (req) => {
    if (req.url().endsWith("/preview/mock-settings.js")) {
      const body = neutralTitle(await (await fetch(req.url())).text());
      return req.respond({ status: 200, contentType: "text/javascript", body });
    }
    req.continue();
  });
  await page.goto(base + path, { waitUntil: "networkidle0" });
  await page.evaluate(() => document.fonts.ready);
  await sleep(1200);
}

const rect = (page, sel) => page.evaluate((s) => { const r = document.querySelector(s)?.getBoundingClientRect(); return r && { x: r.x, y: r.y, w: r.width, h: r.height, r: r.right, b: r.bottom }; }, sel);
const footTop = (page) => page.evaluate(() => { const f = [...document.querySelectorAll("footer, .foot, .footer, .legal")].map((e) => e.getBoundingClientRect().top).filter((t) => t > 200); return f.length ? Math.min(...f) : innerHeight; });
// Phone crops are drawn at PHONE_SCALE: the clip's scale makes Chrome render them afresh at that
// size (the same pixels as a window at that device scale), without reloading the page.
async function shot(page, name, x, y, r, b) {
  const scale = name.endsWith("-phone") ? PHONE_SCALE : SCALE;
  const clip = { x: Math.round(x), y: Math.round(y), width: Math.round(r - x), height: Math.round(b - y) };
  await page.screenshot({ path: `${out}/${name}.png`, clip: { ...clip, scale: scale / SCALE } });
  console.log(name, `${clip.width}x${clip.height} CSS`, `-> ${clip.width * scale}x${clip.height * scale}`);
}
async function clickText(page, sel, text) {
  await page.evaluate((s, t) => [...document.querySelectorAll(s)].find((e) => e.textContent.trim() === t)?.click(), sel, text);
}

const jobs = {
  // The Skip case: the warnings sit inside the panel, whole; the panel ends on its own edge.
  async "item-check"(page) {
    await open(page, "overlay.html?case=skip", 600, 1300);
    const el = await page.$(".panel");
    await el.screenshot({ path: `${out}/item-check.png` });
    const r = await rect(page, ".panel");
    console.log("item-check", `${Math.round(r.w)}x${Math.round(r.h)} CSS`);
  },
  async "main-window"(page) {
    await open(page, "settings.html", 1000, 900);
    await shot(page, "main-window", 8, 62, 992, 762);
    await shot(page, "main-window-phone", 12, 206, 416, 762);
    // Phone: the guide's gear, cut in the gap between the Helmet and the Amulet.
    const p = await page.evaluate(() => {
      const cards = [...document.querySelectorAll("#home-grid *")].filter((e) => /^(Helmet|Lapis Amulet)/i.test(e.textContent.trim()) && e.getBoundingClientRect().width > 80 && e.getBoundingClientRect().width < 200);
      return cards.map((e) => { const r = e.getBoundingClientRect(); return [e.className, Math.round(r.x), Math.round(r.right), Math.round(r.y), Math.round(r.bottom)]; });
    });
    console.log("main cards", JSON.stringify(p));
  },
  async "item-targets"(page) {
    await open(page, "settings.html#targets", 1320, 1060);
    await shot(page, "item-targets", 452, 174, 1306, (await footTop(page)) - 18);
    // Phone: the trade search, cut in the gap after the second ticked stat.
    await shot(page, "item-targets-phone", 470, 636, 998, 970);
  },
  async "passive-tree"(page) {
    // The narrowest window in which "Your numbers" holds its own contents (narrower, its last row spills past its edge).
    for (const w of [1160, 1200, 1240, 1280, 1320]) {
      await open(page, "settings.html#tree", w, 820);
      await sleep(4000);
      await clickText(page, "#tree-root .seg-btn", "Your tree");
      await sleep(2500);
      await page.evaluate(() => document.querySelector("#tree-root .tree-other input")?.click());
      await sleep(2500);
      const fit = await page.evaluate(() => { const h = document.querySelector("#tree-root .tree-hud").getBoundingClientRect().right; return Math.max(...[...document.querySelectorAll("#tree-root .tree-hud *")].map((e) => e.getBoundingClientRect().right)) <= h - 4; });
      console.log("width", w, "hud fits", fit);
      if (fit) break;
    }
    // A passive the guide has, two steps from yours, so the tooltip shows the passives on the way.
    const found = await page.evaluate(async () => {
      const canvas = document.querySelector("#tree-root canvas");
      const box = canvas.getBoundingClientRect();
      const fire = (type, x, y) => canvas.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, bubbles: true, pointerId: 1, button: 0 }));
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const seen = new Set();
      const hud = document.querySelector("#tree-root .tree-hud").getBoundingClientRect();
      for (let y = box.top + 140; y < box.bottom - 250; y += 7) for (let x = box.left + 60; x < hud.left - 330; x += 7) {
        fire("pointermove", x, y);
        if (canvas.style.cursor !== "pointer") continue;
        const tip = document.querySelector(".tree-tip");
        const name = tip?.querySelector(".tree-tip-name")?.textContent;
        if (!name || seen.has(x + "," + y) || name === "Attribute") continue;
        seen.add(x + "," + y);
        await sleep(450);
        const t = tip.textContent;
        if (/With the 2 passives on the way/.test(t) && /The guide has this passive/.test(t) && /DPS \+/.test(t) && !/Calculating/.test(t)) return { x, y, name, t: t.slice(0, 260) };
      }
      return null;
    });
    console.log("tree hover:", found);
    if (!found) throw new Error("no passive found");
    await sleep(600);
    const tip = await rect(page, ".tree-tip");
    const hud = await rect(page, "#tree-root .tree-hud");
    const bar = await rect(page, "#tree-root .tree-other");
    const seg = await page.evaluate(() => Math.max(...[...document.querySelectorAll("#tree-root .seg-btn")].slice(0, 3).map((e) => e.getBoundingClientRect().right)));
    const srch = await rect(page, "#tree-root .tree-search");
    const top = Math.min(bar.y, tip.y) - 18;
    // Ends just after the Your numbers panel.
    await shot(page, "passive-tree", (seg + srch.x) / 2, top, hud.r + 10, Math.max(tip.b, hud.b) + 28);
    await shot(page, "passive-tree-phone", tip.x - 14, tip.y - 14, tip.r + 14, tip.b + 14);
  },
  async "guide-gap"(page) {
    await open(page, "gap.html", 1080, 980);
    await page.evaluate(() => document.querySelectorAll("button.rl")[0]?.click());
    await sleep(1200);
    const main = await rect(page, ".report-main");
    const ft = await footTop(page);
    await shot(page, "guide-gap", 8, main.y - 8, 1072, Math.min(main.b + 8, ft - 2));
    const d = await rect(page, ".report-detail");
    await shot(page, "guide-gap-phone", d.x - 10, d.y - 10, d.r + 10, Math.min(d.b + 10, ft - 2));
  },
  async "patch-impact"(page) {
    await open(page, "patch.html", 1080, 900);
    await page.evaluate(() => document.querySelectorAll("button.rl")[0]?.click());
    await sleep(1200);
    const main = await rect(page, ".report-main");
    await shot(page, "patch-impact", 8, 40, 1072, main.b + 8);
    const d = await rect(page, ".report-detail");
    await shot(page, "patch-impact-phone", d.x - 10, d.y - 10, d.r + 10, d.b + 10);
  },
  async "loot-filter"(page) {
    await open(page, "settings.html#filter", 1000, 960);
    await sleep(1500);
    const create = await rect(page, "#filter-root .fb-create");
    await shot(page, "loot-filter", 8, 124, 992, create.b + 6);
    // Phone: the left of the preview, cut in the gap between Crone Knife and Altar Robe.
    await shot(page, "loot-filter-phone", 22, 164, 385, 800);
  },
};

const browser = await puppeteer.launch({ executablePath, headless: true, args: ["--hide-scrollbars"] });
for (const [name, job] of Object.entries(jobs)) {
  if (only && !only.split(",").includes(name)) continue;
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.log("Page error in", name, e.message));
  await job(page);
  await page.close();
}
await browser.close();
