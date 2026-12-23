// Checks that what the site offers is what it should: only addresses on a short list, the download
// links and checksums that GitHub has for the release, and no file of a kind the site doesn't use.
// scripts/watch-site.ts runs it on the built site in CI and before each deploy, and on the live
// site every hour. No npm packages, so a hijacked one can't change the check itself. What it reads
// is what the pages say: before a deploy also in a browser, once their scripts have run, and on the
// live site by comparing the files with the deployed ones. A script in the build that changes a link
// only when a visitor presses it goes unnoticed. Pure: no network or file access here.

import { LINUX_FILE, WINDOWS_FILE } from "./release.ts";

const REPO = "https://github.com/andrius-burba-94/PoEssential";
const SITE = "https://poessential.com";
const FILES = [WINDOWS_FILE, LINUX_FILE] as const;
const HOUR = 3_600_000;

/** Every address outside the site that a page may hold, besides the two downloads. A new one goes here. */
const OUTSIDE = new Set([
  REPO,
  `${REPO}/issues`,
  `${REPO}/releases`,
  `${REPO}/security/advisories/new`,
  `${REPO}/blob/main/LICENSE`,
  `${REPO}/blob/main/docs/features.md`,
  "https://www.pathofexile.com/developer/docs#policy",
  "mailto:contact@poessential.com",
  "mailto:?subject=PoEssential&body=https%3A%2F%2Fpoessential.com%2F",
]);
/** The kinds of file the site is made of. */
const OWN_FILE = /\.(?:html|txt|xml|css|js|webp|png|ico|woff2|mp4)$/;

/** The site may lag this long behind the app before it is worth an email, and then before every run fails. */
export const HOURS_BEHIND = { daily: 24, always: 48 };

/** The parts of a release in GitHub's API that the watch reads. */
export interface GitHubRelease {
  tag_name: string;
  published_at: string;
  draft: boolean;
  prerelease: boolean;
  assets: { name: string; digest: string | null; updated_at: string }[];
}

/** Pages by address ("/download/"), as the raw HTML. */
export type Pages = Record<string, string>;

const unique = (values: Iterable<string>) => [...new Set(values)];
/** A page without its comments, which can hide a right answer beside a wrong one. */
const shownParts = (html: string) => html.replace(/<!--[^]*?-->/g, "");
const decode = (s: string) =>
  s
    .replace(/&#x([0-9a-f]+);?/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&#(\d+);?/g, (_, n) => String.fromCodePoint(Number(n)))
    .replaceAll("&quot;", '"')
    .replaceAll("&amp;", "&");

/** The start of an attribute that holds an address. Browsers accept a slash or a quote before it too. */
const HOLDS_ADDRESS = "[\\s\"'/](?:href|src|action|formaction|data|poster)";

/** Every address in the page: in its attributes, and any full address in its text or scripts. */
export function addresses(html: string): string[] {
  const page = shownParts(html);
  return unique(
    [
      ...page.matchAll(new RegExp(`${HOLDS_ADDRESS}="([^"]*)"`, "gi")),
      ...page.matchAll(/((?:https?:\/\/|mailto:(?=\S)|javascript:(?=\S)|data:(?=[a-z]+\/)|blob:(?=\S)|(?<![:\w])(?=\/\/))[^\s"'<>\\`]*)/gi),
    ].map((match) => decode(match[1])),
  );
}

const fileLink = (tag: string, name: string) => `${REPO}/releases/download/${tag}/${name}`;

/** The one app version the pages' download links name, such as "v0.9.28". */
export function shownTag(pages: Pages): string {
  const tags = unique(
    Object.values(pages)
      .flatMap(addresses)
      .flatMap((a) => /^https:\/\/github\.com\/andrius-burba-94\/PoEssential\/releases\/download\/(v\d+\.\d+\.\d+)\//.exec(a)?.[1] ?? []),
  );
  if (tags.length !== 1) {
    throw new Error(`The download links should name one app version; they name: ${tags.join(", ") || "none"}.`);
  }
  return tags[0];
}

/** Whether a browser on this page stays on the site with this address, and gets a kind of file it uses. */
function staysOnSite(address: string, path: string): boolean {
  if (!/^(?:#|\/)/.test(address) && !address.startsWith(`${SITE}/`)) return false;
  // Read the way a browser does: "/\\example.com" and "/<tab>/example.com" lead to example.com.
  const url = URL.parse(address, SITE + path);
  return url?.origin === SITE && (/\/[^./]*$/.test(url.pathname) || OWN_FILE.test(url.pathname));
}

/** Addresses, and ways of writing them, that no page of the site should have. */
export function addressProblems(pages: Pages, tag: string): string[] {
  const allowed = new Set([...OUTSIDE, ...FILES.map((name) => fileLink(tag, name))]);
  const problems: string[] = [];
  for (const [path, html] of Object.entries(pages)) {
    for (const address of addresses(html)) {
      if (!allowed.has(address) && !staysOnSite(address, path)) {
        problems.push(`${path} has an address that is not on the list: ${address}`);
      }
      if (/&[a-z]\w*;/i.test(address)) problems.push(`${path} has an address with a letter written as a code: ${address}`);
    }
    const markup = shownParts(html).replace(/(<script\b[^>]*>)[^]*?<\/script>/gi, "$1");
    if (new RegExp(`<[^>]*${HOLDS_ADDRESS}\\s*=\\s*(?!")`, "i").test(markup)) {
      problems.push(`${path} has an address that is not in double quotes.`);
    }
    if (/<meta\b[^>]*http-equiv\s*=\s*["']?\s*refresh/i.test(decode(markup))) {
      problems.push(`${path} sends its visitors on to another page.`);
    }
    // It would save a file under another name than its own.
    if (/<[^>]*\sdownload\b/i.test(markup.replace(/"[^"]*"/g, '"" '))) {
      problems.push(`${path} has a link that gives its file another name.`);
    }
  }
  return problems;
}

/** What is wrong with the pages' downloads, compared with the release they name. */
export function downloadProblems(pages: Pages, release: GitHubRelease): string[] {
  const problems: string[] = [];
  const digests: string[] = [];
  for (const name of FILES) {
    const asset = release.assets.find((a) => a.name === name);
    const digest = /^sha256:([0-9a-f]{64})$/.exec(asset?.digest ?? "")?.[1];
    if (!asset || !digest) return [`GitHub shows no ${name} with a checksum in release ${release.tag_name}.`];
    digests.push(digest);
    // The app's files are uploaded to a draft, so a later change means the file was replaced.
    if (Date.parse(asset.updated_at) > Date.parse(release.published_at)) {
      problems.push(`${name} was changed on GitHub after release ${release.tag_name} was published.`);
    }
  }

  for (const path of ["/", "/download/"]) {
    for (const name of FILES) {
      if (!shownParts(pages[path] ?? "").includes(`href="${fileLink(release.tag_name, name)}"`)) {
        problems.push(`${path} has no link to ${name} of ${release.tag_name}.`);
      }
    }
  }

  for (const [path, html] of Object.entries(pages)) {
    const page = shownParts(html);
    // All tags out, so a checksum cut up by them still reads as one.
    const joined = decode(page.replace(/<script\b[^]*?<\/script>/gi, " ").replace(/<[^>]+>/g, "")).replace(/\s+/g, "");
    for (const text of [joined, page]) {
      for (const [run] of text.matchAll(/[0-9a-f]{64,}/gi)) {
        if (!digests.some((d) => run.toLowerCase().includes(d))) {
          problems.push(`${path} shows a checksum GitHub does not have: ${run.slice(0, 80)}`);
        }
      }
    }
    if (path !== "/download/") continue;
    // Each file's name, then its own checksum.
    const order = [WINDOWS_FILE, digests[0], LINUX_FILE, digests[1]].map((s) => joined.toLowerCase().indexOf(s.toLowerCase()));
    if (order.includes(-1) || order.some((at, i) => i > 0 && at < order[i - 1])) {
      problems.push("/download/ does not show each file's name followed by GitHub's checksum for it.");
    }
  }
  return unique(problems);
}

/** Files that have no place on the site, such as a program. */
export const strayFiles = (files: string[]) => files.filter((f) => !OWN_FILE.test(f));

/** Whether a file is a program or an archive, whatever its name says. */
export const isProgram = (bytes: Uint8Array) =>
  ["MZ", "\x7fELF", "PK\x03\x04"].some((start) => Buffer.from(bytes.subarray(0, start.length)).toString("latin1") === start);

/** How long the site has been missing a newer release, in whole hours, or 0 when it is up to date. */
export function hoursBehind(tag: string, releases: GitHubRelease[], now: Date): number {
  const published = releases.filter((r) => !r.draft && !r.prerelease);
  const shown = published.find((r) => r.tag_name === tag);
  const newer = published
    .map((r) => Date.parse(r.published_at))
    // A version no longer in the list is older than all of them.
    .filter((time) => !shown || time > Date.parse(shown.published_at));
  if (newer.length === 0) return 0;
  return Math.max(0, Math.floor((now.getTime() - Math.min(...newer)) / HOUR));
}

/** Whether being this far behind should fail the run: once a day at first, then always. */
export const tooFarBehind = (hours: number, now: Date) =>
  hours > HOURS_BEHIND.always || (hours > HOURS_BEHIND.daily && now.getUTCHours() === 8);

/** A message for the public log: one line of plain text, cut short, so a page can't write commands there. */
export const logLine = (message: string) => {
  const line = message.replace(/[^\x20-\x7e]+/g, " ").replaceAll("::", ": :");
  return line.length > 300 ? `${line.slice(0, 297)}...` : line;
};
