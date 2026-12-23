// Downloads the two files a built site links to and checks that the owner signed them
// (lib/release-signature.ts). The deploy runs it before it copies anything:
//
//   node scripts/check-signature.ts out
//
// lib/site-watch.ts has then already tied the links and checksums on the pages to this release.
// No npm packages, so a hijacked one can't change the check itself.

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { LINUX_FILE, WINDOWS_FILE } from "../lib/release.ts";
import { signatureProblem } from "../lib/release-signature.ts";
import { logLine, shownTag } from "../lib/site-watch.ts";

const [folder = "out"] = process.argv.slice(2);

async function download(url: string): Promise<Response> {
  const response = await fetch(url, { headers: { "User-Agent": "poessential-site-deploy" }, signal: AbortSignal.timeout(180_000) });
  if (response.status !== 200 || !response.body) throw new Error(`${url} answered ${response.status}.`);
  return response;
}

try {
  const page = readFileSync(join(folder, "download", "index.html"), "utf8");
  const tag = shownTag({ "/download/": page });
  for (const [file, feed] of [[WINDOWS_FILE, "latest.yml"], [LINUX_FILE, "latest-linux.yml"]]) {
    const base = `https://github.com/andrius-burba-94/PoEssential/releases/download/${tag}`;
    const sha256 = createHash("sha256");
    const sha512 = createHash("sha512");
    for await (const part of (await download(`${base}/${file}`)).body as unknown as AsyncIterable<Uint8Array>) {
      sha256.update(part);
      sha512.update(part);
    }
    // The file that was signed must be the one whose checksum the page shows.
    const shown = page.replace(/<[^>]+>/g, "").toLowerCase();
    if (!shown.includes(sha256.digest("hex"))) throw new Error(`${file} of ${tag} is not the file whose checksum the page shows.`);
    const problem = signatureProblem(tag.slice(1), sha512.digest("base64"), await (await download(`${base}/${feed}`)).text());
    if (problem) throw new Error(`${file} of ${tag} may not go on the site: ${problem}.`);
    console.log(`OK: ${file} of ${tag} is signed by the owner.`);
  }
} catch (error) {
  console.error(`::error::${logLine((error as Error).message)}`);
  process.exitCode = 1;
}
