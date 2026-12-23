// Serves the static export the way the live nginx does, for the browser tests and local checks.
// Usage: node scripts/serve.mjs <folder> <port>
//
// For each request: the file at the path, else the path's index.html, else 404.html with status
// 404. Text is gzipped when the browser accepts it, and part of a file is sent when asked for one
// range of it, as browsers do for video. Listens on 127.0.0.1 only, and refuses any
// path that would leave the folder. No dependencies.
import { createServer } from "node:http";
import { readFileSync, statSync } from "node:fs";
import { extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { gzipSync } from "node:zlib";

const [folder = "out", portArg = "4173"] = process.argv.slice(2);
const root = resolve(folder);
const port = Number(portArg);

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".svg": "image/svg+xml; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".mp4": "video/mp4",
  ".woff2": "font/woff2",
};
// The fixed headers planned for the live server (docs/PLAN.md, step 7), sent with every response.
// Strict-Transport-Security is left out: this server is plain HTTP on this computer, where browsers
// ignore it. The live server sends it.
const SECURITY_HEADERS = {
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  // Features the site never uses, and full screen, which only the site's own clip may use.
  // clipboard-write is not listed: the Copy buttons need it.
  "permissions-policy": [
    "accelerometer", "autoplay", "bluetooth", "camera", "display-capture", "encrypted-media",
    "fullscreen", "geolocation", "gyroscope", "hid", "idle-detection", "local-fonts", "magnetometer",
    "microphone", "midi", "payment", "picture-in-picture", "publickey-credentials-get",
    "screen-wake-lock", "serial", "usb", "xr-spatial-tracking",
  ].map((feature) => `${feature}=${feature === "fullscreen" ? "(self)" : "()"}`).join(", "),
  // The rest of the policy is in each page (lib/page-policy.ts). Browsers enforce both.
  "content-security-policy": "frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
};
const isText = (type) => /^text\/|json|xml|svg/.test(type);

function isFile(path) {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
}

if (!isFile(join(root, "index.html"))) {
  console.error(`serve: ${root} has no index.html. Run "npm run build" first.`);
  process.exit(1);
}

/** The file to send and its status, or null when the path is not allowed. */
function locate(pathname) {
  const target = resolve(root, "." + pathname);
  const rel = relative(root, target);
  // Outside the folder: the parent itself, anything under it, or another drive. A name that only
  // starts with two dots, such as "..notes", stays allowed.
  if (rel === ".." || rel.startsWith(".." + sep) || isAbsolute(rel)) return null;
  if (isFile(target)) return { file: target, status: 200 };
  if (isFile(join(target, "index.html"))) return { file: join(target, "index.html"), status: 200 };
  return { file: join(root, "404.html"), status: 404 };
}

createServer((req, res) => {
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) res.setHeader(name, value);
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { allow: "GET, HEAD" }).end();
    return;
  }
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url ?? "/", "http://localhost").pathname);
  } catch {
    res.writeHead(400).end();
    return;
  }
  const found = pathname.includes("\0") ? null : locate(pathname);
  if (!found) {
    res.writeHead(400).end();
    return;
  }

  const type = TYPES[extname(found.file)] ?? "application/octet-stream";
  let body = readFileSync(found.file);
  const headers = { "content-type": type, "cache-control": "no-cache" };
  if (isText(type)) {
    headers.vary = "Accept-Encoding";
    if (/\bgzip\b/.test(req.headers["accept-encoding"] ?? "")) {
      body = gzipSync(body);
      headers["content-encoding"] = "gzip";
    }
  }
  let status = found.status;
  const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? "");
  if (range && status === 200 && !headers["content-encoding"] && Number(range[1]) < body.length) {
    const start = Number(range[1]);
    const end = range[2] ? Math.min(Number(range[2]), body.length - 1) : body.length - 1;
    headers["content-range"] = `bytes ${start}-${end}/${body.length}`;
    body = body.subarray(start, end + 1);
    status = 206;
  }
  headers["accept-ranges"] = "bytes";
  headers["content-length"] = body.length;
  res.writeHead(status, headers);
  res.end(req.method === "HEAD" ? undefined : body);
}).listen(port, "127.0.0.1", () => {
  console.log(`Serving ${root} at http://127.0.0.1:${port}/`);
});
