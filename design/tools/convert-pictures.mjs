// Turns the captures of capture-panels.mjs and capture-features.mjs into the site's WebP files, at
// the widths the pages' srcset lists. Downscales only: a width wider than the capture is left out.
//
//   npm install --no-save sharp@0.35.6
//   node convert-pictures.mjs <folder with the captures> [public folder] [capture,capture...]
//
// With names of captures, such as panel-keep,main-window, only the files made from those are written.
//
// Look at the results, and update the alt texts, before committing them.

import sharp from "sharp";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const [captures, publicDir = fileURLToPath(new URL("../../public", import.meta.url)), only] = process.argv.slice(2);
if (!captures) {
  console.error("Usage: node convert-pictures.mjs <folder with the captures> [public folder] [capture,capture...]");
  process.exit(1);
}
const PART = [480, 731, 1100, 1462, 1875];
const PHONE = [480, 720, 1080, 1290];

/** [capture, file in public/images, widths, quality, part to keep, in the capture's own pixels] */
const jobs = [
  ...["keep", "skip"].map((n) => [`panel-${n}`, `panel-${n}`, [470, 700, 940, 1050, 1410], 90]),
  // Home on a phone shows only the top of the Keep panel.
  ["panel-keep", "panel-keep-phone", PHONE, 88, { bottom: 990 }],
  // The top of each answer's panel: the item, the answer, the reason and the three numbers. On a
  // phone the item's own line is left out.
  ...["keep", "craft", "maybe", "skip"].flatMap((n) => [
    [`panel-${n}`, `answers/${n}`, [470, 700, 940, 1410], 90, { bottom: 807 }],
    [`panel-${n}`, `answers/${n}-phone`, PHONE, 80, { top: 208, bottom: 807 }],
  ]),
  // The price check. Home shows two whole panels, and on a phone the first one's listings; Features the
  // second panel too, a ring's stats before the search, and its listings after it.
  ...["unique", "exchange"].map((n) => [`price-${n}`, `price-${n}`, [470, 700, 940, 1050, 1410], 90]),
  ["price-unique", "price-unique-phone", PHONE, 88, { top: 1110, bottom: 2160 }],
  ["price-stats", "price/stats", [470, 700, 940, 1050, 1410], 90, { bottom: 1482 }],
  ["price-gear", "price/listings", [470, 700, 940, 1050, 1410], 90, { top: 1326 }],
  // The three on a phone, cut to what their words are about: the stats and Search, the ten listings, and
  // the price with its graph. They come soon after the answers, and the page has to stay light there.
  ["price-stats", "price/stats-phone", PHONE, 80, { top: 214, bottom: 1482 }],
  ["price-gear", "price/listings-phone", PHONE, 80, { top: 1500, bottom: 2583 }],
  ["price-exchange", "price/exchange-phone", PHONE, 80, { top: 214, bottom: 1240 }],
  // The whole windows. (Patch impact is shown in one version, across the page.)
  ...["main-window", "item-targets", "passive-tree", "guide-gap", "loot-filter"].map((n) => [n, `features/${n}`, [960, 1280, 1600, 2048], 90]),
  ...[["main-window", 1616], ["item-targets", 2072], ["passive-tree", 1432], ["guide-gap", 1812], ["patch-impact", 1812], ["loot-filter", 1300]].map(([n, whole]) => [`${n}-phone`, `features/${n}-phone`, [...PHONE.filter((w) => w + 10 < whole), whole], 80]),
  ["crop-item-targets", "features/item-targets-crop", PART, 90],
  ["crop-guide-gap", "features/guide-gap-crop", PART, 90],
  ["crop-patch-impact", "features/patch-impact-crop", PART, 90],
  ["crop-patch-wide", "features/patch-impact-wide", [...PART, 2640, 3520], 88],
  // The guide's gear, without the panels beside it.
  ["main-window", "features/main-window-crop", PART, 90, { top: 381, right: 2022, bottom: 2100 }],
  ["crop-passive-tree", "features/passive-tree-crop", PART, 90],
  ["home-passive-tree-phone", "features/passive-tree-home-phone", PHONE, 82],
  ["home-loot-filter-phone", "features/loot-filter-home-phone", PHONE, 82],
  ["crop-loot-filter", "features/loot-filter-crop", PART, 90],
];

for (const dir of ["answers", "features", "price"]) mkdirSync(join(publicDir, "images", dir), { recursive: true });
await Promise.all(
  jobs.filter(([capture]) => !only || only.split(",").includes(capture)).map(async ([capture, file, widths, quality, part]) => {
    const source = join(captures, `${capture}.png`);
    const whole = await sharp(source).metadata();
    const { left = 0, top = 0, right = whole.width, bottom = whole.height } = part ?? {};
    const [width, height] = [right - left, bottom - top];
    // On the page's own colour: the app's panels are 98% opaque, and that layer would cost weight unseen.
    const cut = await sharp(source).extract({ left, top, width, height }).flatten({ background: "#0a0b0d" }).png({ compressionLevel: 1 }).toBuffer();
    // Skipping a width would leave an old picture in its place.
    const wider = widths.filter((w) => w > width);
    if (wider.length > 0) throw new Error(`${capture} is ${width}px wide, too small for ${wider.join(" and ")}.`);
    for (const w of widths) {
      await sharp(cut).resize({ width: w }).webp({ quality, effort: 6 }).toFile(join(publicDir, "images", `${file}-${w}.webp`));
    }
    console.log(`${file}: ${width}x${height}, widths ${widths.join(", ")}`);
  }),
);
