// Renders the link-preview picture (public/og.png, 1200x630) from og-image.html beside this file.
// The template uses the site's own font and the Keep panel picture from public/, so it is served
// from a small server on 127.0.0.1 for the length of the render: the template at "/", files from
// public/ only. The browser is stopped from asking any other host.
//
// With Chrome installed, from this folder:
//
//   npm install --no-save puppeteer-core@26.1.0 sharp@0.35.6
//   node render-og-image.mjs [output file]       (default: ../../public/og.png)
//
// sharp reduces the picture to 256 colours (with dithering), which keeps it well under 150 KB
// without visible banding in the light. Look at the result before committing it.

import puppeteer from "puppeteer-core";
import sharp from "sharp";
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL(".", import.meta.url));
const publicDir = join(here, "..", "..", "public");
const out = process.argv[2] || join(publicDir, "og.png");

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

const TYPES = { ".html": "text/html", ".woff2": "font/woff2", ".webp": "image/webp" };
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  const file = path === "/" ? join(here, "og-image.html") : normalize(join(publicDir, path));
  if (path !== "/" && !file.startsWith(publicDir + sep)) return res.writeHead(403).end();
  if (!existsSync(file) || !statSync(file).isFile()) return res.writeHead(404).end();
  res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" }).end(readFileSync(file));
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const base = `http://127.0.0.1:${server.address().port}/`;

const browser = await puppeteer.launch({ executablePath, headless: true, args: ["--hide-scrollbars"] });
const page = await browser.newPage();
await page.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 });
await page.setRequestInterception(true);
page.on("request", (r) => {
  if (r.url().startsWith(base)) return r.continue();
  console.error(`Blocked a request to another host: ${r.url()}`);
  return r.abort();
});
await page.goto(base, { waitUntil: "networkidle0" });
await page.evaluate(() => document.fonts.ready);
const png = await page.screenshot({ type: "png" });
await browser.close();
server.close();

await sharp(png).png({ palette: true, colours: 256, dither: 1, compressionLevel: 9, effort: 10 }).toFile(out);
console.log(`${out}: ${statSync(out).size} bytes`);
