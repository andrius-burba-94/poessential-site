// Captures the app's in-game panels at high resolution, so the website never has to enlarge a
// screenshot: one for each of the app's four answers, Keep, Craft, Maybe and Skip, and three of the
// price check.
//
// The app repository ships a design preview that serves its real interface with sample data:
//
//   git clone --branch v0.10.0 https://github.com/andrius-burba-94/PoEssential.git
//   cd PoEssential/overlay
//   (in PoEssential/importer, then in PoEssential/overlay: npm ci --ignore-scripts && npm run build)
//   PORT=5199 node scripts/serve-renderer.mjs
//
// Read that script before you run it. It is a small static server bound to 127.0.0.1. For pages
// that show item pictures, here the price check's orbs, it fetches them from the games' image servers,
// as the app itself does. This tool also runs some of the app's own code, so use a version you trust.
//
// Then, in another terminal, with Chrome and Node 24 or later:
//
//   npm install --no-save puppeteer-core@26.1.0
//   node capture-panels.mjs <output folder> <PoEssential folder> [port]
//
// It writes panel-keep.png, panel-craft.png, panel-maybe.png, panel-skip.png, price-stats.png (a ring
// before the search), price-gear.png (after it), price-unique.png and price-exchange.png, three times
// normal size. convert-pictures.mjs turns them
// into the site's files.
//
// The samples are the preview's own, changed only so that they suit both games and add up. Each
// answer and its reason come from the app's own decideVerdict(), given the facts typed below: keep
// those facts the same as the rows each panel shows. In the price check, the stats of the ring
// and the unique, and which are ticked, come from the app's own readPriceItem(). The unique is a real
// one with rolls it can have (importer/data/generated-poe2/guide-data.json), because players know
// them. The prices are the preview's, and the site calls them examples.
// The league is Standard, because a league's name would soon be an old one. After an app release,
// compare the new pictures with the alt texts in app/showcase.tsx and app/features/page.tsx.

import puppeteer from "puppeteer-core";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const [out, app, portArg] = process.argv.slice(2);
if (!out || !app) {
  console.error("Usage: node capture-panels.mjs <output folder> <PoEssential folder> [port]");
  process.exit(1);
}
const port = Number(portArg) || 5199;
const { decideVerdict } = await import(pathToFileURL(resolve(app, "overlay/src/main/verdict.ts")));
const { setGame } = await import(pathToFileURL(resolve(app, "importer/dist/index.js")));
const { readPriceItem } = await import(pathToFileURL(resolve(app, "overlay/dist/main/price/item.js")));

const executablePath = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
].filter(Boolean).find((p) => existsSync(p));
if (!executablePath) {
  console.error("Chrome not found. Set CHROME_PATH to its executable.");
  process.exit(1);
}

// What the item does to the sample character, as each panel shows it.
const better = { warnings: [], metrics: { dpsLabel: "Full DPS", dpsPct: 5.8, ehpPct: 3.1, lifeDelta: 68 } };
const similar = { warnings: [], metrics: { dpsLabel: "Full DPS", dpsPct: 1.2, ehpPct: 0.9, lifeDelta: -12 } };
const worse = {
  warnings: [{ text: "Fire resistance drops below the cap: 75% → 61%.", bad: true, res: { name: "Fire", before: 75, after: 61 } }],
  metrics: { dpsLabel: "Full DPS", dpsPct: -14.9, ehpPct: -8.4, lifeDelta: 68 },
};
const guide = (level, matched, total, craftable = []) => ({ level, matched, total, craftable });
const answers = {
  keep: decideVerdict(guide("usable", 2, 4), better, false),
  craft: decideVerdict(guide("usable", 2, 4, ["+# to maximum Mana"]), better, false),
  maybe: decideVerdict(guide("usable", 2, 4), similar, false),
  skip: decideVerdict(guide("weak", 1, 3), worse, false),
};

/** Runs in the preview: its sample items, fitted to one answer. */
function show(which, verdict) {
  const cases = structuredClone(window.__cases);
  const set = (rows, key, after, delta, dir) => Object.assign(rows.find((r) => r.key === key), { after, delta, dir });
  const panel = which === "skip" ? cases.skip : cases.keep;
  panel.verdict = verdict;
  const [result] = panel.results;
  const { impact } = panel.pob;
  if (which === "craft") {
    // The app offers a craft only for a stat the guide must have.
    result.rows.find((row) => row.craftable).requirement.priority = "must";
  }
  if (which === "skip") {
    // All skills, as "Full DPS" says, and changes of 10% or more without decimals, as the app writes them.
    panel.pob.dps = { mode: "full" };
    set(impact.rows, "FullDPS", "350.9k", "−15%", -1);
    // Gloves: linked sockets and corruption, in the preview's sample, are for one game only.
    panel.item = {
      name: "Grim Clutches", baseType: "Vaal Wraps", rarity: "RARE", itemLevel: 79,
      facts: {
        type: "Gloves", itemLevel: 79, requires: { level: 75, dex: 52, int: 52 },
        defences: [
          { kind: "evasion", label: "Evasion", value: [90, 90], base: [90, 90] },
          { kind: "energyShield", label: "Energy Shield", value: [27, 27], base: [27, 27] },
        ],
      },
    };
    Object.assign(result, { slot: "Gloves", target: { source: "guide", baseTypes: ["Vaal Wraps"] } });
    for (const row of result.rows) if (row.status === "missing") delete row.tier;
    Object.assign(impact, { slot: "Gloves", replacing: "Vaal Wraps", warnings: impact.warnings.filter((w) => w.bad) });
    // The item has 68 life, so that is what it adds.
    set(impact.rows, "Life", "4,880", "+68", 1);
  } else if (which !== "craft") {
    // The crafting bench is only in Path of Exile 1, and there the app says Craft, not Keep.
    for (const row of result.rows) delete row.craftable;
  }
  if (which === "maybe") {
    panel.item = { name: "Storm Loop", baseType: "Prismatic Ring", rarity: "RARE", itemLevel: 80, facts: { type: "Ring", itemLevel: 80, requires: { level: 60 } } };
    Object.assign(result, { slot: "Ring 1", target: { source: "guide", baseTypes: ["Prismatic Ring"] } });
    Object.assign(impact, { slot: "Ring 1", replacing: "Prismatic Ring" });
    set(impact.rows, "FullDPS", "417.2k", "+1.2%", 1);
    set(impact.rows, "Life", "4,800", "−12", -1);
    set(impact.rows, "TotalEHP", "38.5k", "+0.9%", 1);
    impact.rows = impact.rows.filter((r) => ["FullDPS", "Life", "TotalEHP"].includes(r.key));
    const [life, cold, lightning, mana] = result.rows;
    result.rows = [{ ...life, status: "partial", value: 31, tier: 6 }, cold, { ...lightning, status: "match", value: 33, tier: 4 }, mana];
  }
  window.__show(panel);
  for (const e of [document.documentElement, document.body]) e.style.background = "transparent";
}

const browser = await puppeteer.launch({ executablePath, headless: true, args: ["--hide-scrollbars"] });
const page = await browser.newPage();
await page.setViewport({ width: 640, height: 1300, deviceScaleFactor: 3 });
for (const [which, verdict] of Object.entries(answers)) {
  await page.goto(`http://127.0.0.1:${port}/overlay.html?case=keep`, { waitUntil: "networkidle0" });
  await page.evaluate(show, which, verdict);
  await page.evaluate(() => document.fonts.ready);
  await new Promise((done) => setTimeout(done, 600));
  const panel = await page.$("#root");
  if (!panel) throw new Error(`No #root for ${which}. Has the app's overlay markup changed?`);
  await panel.screenshot({ path: `${out}/panel-${which}.png`, omitBackground: true });
  const { width, height } = await panel.boundingBox();
  // Where the panel's second part starts: the Features page shows the part above it.
  const cut = await page.evaluate(() => document.querySelector("#root .verdict").getBoundingClientRect().bottom - document.querySelector("#root").getBoundingClientRect().top);
  console.log(`${which}: "${verdict.title}: ${verdict.reason}", ${width}x${height}, answer ends at ${cut}`);
}

// ---- The price check
// The app's own reading of two items, with the minimums at the item's own values, as the app starts.
setGame("poe2");
const read = (...lines) => readPriceItem(lines.join("\n"), false, 0);
const ring = read(
  "Item Class: Rings", "Rarity: Rare", "Miracle Turn", "Sapphire Ring", "--------", "Item Level: 81", "--------",
  "+30% to Cold Resistance (implicit)", "--------",
  "+106 to maximum Life", "+35% to Fire Resistance", "20% increased Cast Speed", "8% increased Rarity of Items found",
);
const helmet = read(
  "Item Class: Helmets", "Rarity: Unique", "Ezomyte Peak", "Soldier Greathelm", "--------", "Item Level: 81", "--------",
  "83% increased Armour", "+71 to maximum Life", "4.7 Life Regeneration per second", "+138 to Stun Threshold",
  "21% increased Area of Effect", "Unwavering Stance",
);
/** The preview's sample prices, with those items' stats and in the Standard league. */
function sample(text) {
  const result = text
    .replace(/const ring = \(\) => \[.*\];/, () => `const ring = () => (${JSON.stringify(ring.rows)});`)
    .replace(/const rolls = \(\) => \[.*\];/, () => `const rolls = () => (${JSON.stringify(helmet.rows)});`)
    .replace(`name: "Quill Rain", baseType: "Shortbow", rarity: "UNIQUE", type: "bow"`, () => `name: "${helmet.name}", baseType: "${helmet.baseType}", rarity: "UNIQUE", type: "${helmet.type}"`)
    .replaceAll(/\bleague: "[^"]+"/g, `league: "Standard"`);
  if (![JSON.stringify(ring.rows), JSON.stringify(helmet.rows), `name: "Ezomyte Peak"`, `league: "Standard"`].every((x) => result.includes(x))) {
    throw new Error("The preview's sample prices have changed shape: look at them, then update sample().");
  }
  return result;
}
await page.setRequestInterception(true);
page.on("request", async (req) => {
  if (!req.url().endsWith("/preview/mock-price.js")) return req.continue();
  return req.respond({ status: 200, contentType: "text/javascript", body: sample(await (await fetch(req.url())).text()) });
});
for (const [name, state] of [["stats", "rare"], ["gear", "found"], ["unique", "unique"], ["exchange", "exchange"]]) {
  await page.goto(`http://127.0.0.1:${port}/overlay.html?case=price-${state}`, { waitUntil: "networkidle0" });
  await page.evaluate(() => {
    for (const e of [document.documentElement, document.body]) e.style.background = "transparent";
    return document.fonts.ready;
  });
  await new Promise((done) => setTimeout(done, 600));
  const panel = await page.$("#root");
  await panel.screenshot({ path: `${out}/price-${name}.png`, omitBackground: true });
  const { width, height } = await panel.boundingBox();
  // Where the listings start: the Features page shows the part above it and the part from there on.
  const cut = await page.evaluate(() => {
    const heading = [...document.querySelectorAll("#root *")].find((e) => !e.children.length && /^Ten cheapest listings$/i.test(e.textContent.trim()));
    return heading && heading.getBoundingClientRect().top - document.querySelector("#root").getBoundingClientRect().top;
  });
  console.log(`price ${name}: ${width}x${height}${cut ? `, listings' heading at ${cut}` : ""}`);
}
await browser.close();
