// Downloads the two files a built site links to and checks that the owner signed them
// (lib/release-signature.ts). The deploy runs it before it copies anything:
//
//   node scripts/check-signature.ts out
//
// scripts/watch-site.ts has then already tied the links and checksums on the pages to this release.
// No npm packages, so a hijacked one can't change the check itself.

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SIGNED_FILES, signatureProblem } from "../lib/release-signature.ts";
import { logLine, shownTag } from "../lib/site-watch.ts";
import { tryThreeTimes } from "./try-three-times.ts";

const [folder = "out"] = process.argv.slice(2);

async function open(url: string): Promise<Response> {
  const response = await fetch(url, { headers: { "User-Agent": "poessential-site-deploy" }, signal: AbortSignal.timeout(120_000) });
  if (response.status !== 200) throw new Error(`answered ${response.status}`);
  return response;
}

/** What the check needs to know of a file, without keeping its 130 MB. */
async function fingerprint(url: string) {
  const sha256 = createHash("sha256");
  const sha512 = createHash("sha512");
  let start = "";
  for await (const part of (await open(url)).body as unknown as AsyncIterable<Uint8Array>) {
    if (start.length < 4) start += Buffer.from(part.subarray(0, 4)).toString("latin1");
    sha256.update(part);
    sha512.update(part);
  }
  return { start, sha256: sha256.digest("hex"), sha512: sha512.digest("base64") };
}

try {
  const page = readFileSync(join(folder, "download", "index.html"), "utf8");
  const tag = shownTag({ "/download/": page });
  const shown = page.replace(/<[^>]+>/g, "").toLowerCase();
  for (const wanted of SIGNED_FILES) {
    const base = `https://github.com/andrius-burba-94/PoEssential/releases/download/${tag}`;
    const got = await tryThreeTimes(`${base}/${wanted.file}`, () => fingerprint(`${base}/${wanted.file}`));
    const feed = await tryThreeTimes(`${base}/${wanted.feed}`, async () => (await open(`${base}/${wanted.feed}`)).text());
    // The file that was signed must be the one whose checksum the page shows.
    if (!shown.includes(got.sha256)) throw new Error(`${wanted.file} of ${tag} is not the file whose checksum the page shows.`);
    const problem = signatureProblem(tag.slice(1), wanted, { ...got, feed });
    if (problem) throw new Error(`${wanted.file} of ${tag} may not go on the site: ${problem}.`);
    console.log(`OK: ${wanted.file} of ${tag} is signed by the owner.`);
  }
} catch (error) {
  console.error(`::error::${logLine((error as Error).message)}`);
  process.exitCode = 1;
}
