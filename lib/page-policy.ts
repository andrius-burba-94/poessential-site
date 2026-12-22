// Writes each exported page's Content-Security-Policy (docs/PLAN.md, step 7): a meta tag directly
// after <meta charset>, listing the SHA-256 of that page's inline scripts.
//
// The patterns below rely on how React writes a page: attributes in double quotes, and <, > and "
// escaped in text and values. If that ever changes, the hashes come out wrong and the browser
// blocks the script rather than allowing a stranger's; e2e/policy.spec.ts compares them with what
// a real browser reads.

import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

/** The start every exported page must have; the policy goes right after it. */
const PAGE_START = /^<!DOCTYPE html><html[^>]*><head><meta charset="utf-8"\/?>/i;
const POLICY_TAG = /<meta http-equiv="Content-Security-Policy"[^>]*>/;
const SCRIPT = /(<script\b[^>]*>)([^]*?)<\/script>/gi;

/** Things in a page's markup that the policy would block and a hash cannot allow. */
const BLOCKED: [what: string, pattern: RegExp][] = [
  ["an inline <style> block", /<style\b/i],
  ["a style attribute", /\sstyle="/i],
  ["an inline event handler", /\son[a-z]+="/i],
  ["a javascript: link", /="\s*javascript:/i],
  ["a frame or embedded object", /<(?:iframe|frame|object|embed)\b/i],
];

/** The page with its policy in place; an earlier policy is replaced. Throws if it cannot be right. */
export function addPolicy(page: string): string {
  const html = page.replace(POLICY_TAG, "");
  const start = PAGE_START.exec(html)?.[0];
  if (!start) {
    throw new Error(
      `does not start with <!DOCTYPE html>, <html>, <head> and <meta charset="utf-8">, but with: ${html.slice(0, 200)}`,
    );
  }

  const hashes = new Set<string>();
  const markup = html.replace(SCRIPT, (_, tag: string, body: string) => {
    // A browser may end such a script elsewhere, or change it before hashing.
    if (/<!--|<script|\r/i.test(body)) {
      throw new Error(`has a script that cannot be read safely: ${body.slice(0, 120)}`);
    }
    if (!/\ssrc="/i.test(tag)) {
      hashes.add(`'sha256-${createHash("sha256").update(body).digest("base64")}'`);
    }
    return `${tag}</script>`;
  });
  for (const [what, pattern] of BLOCKED) {
    const at = markup.search(pattern);
    if (at === -1) continue;
    const tag = markup.lastIndexOf("<", at);
    throw new Error(`has ${what}, which the policy would block: ${markup.slice(tag, tag + 120)}`);
  }

  const policy = [
    "default-src 'none'",
    ["script-src 'self'", ...hashes].join(" "),
    "style-src 'self'",
    "img-src 'self'",
    "font-src 'self'",
    "media-src 'self'",
    // The router fetches page data from the site itself.
    "connect-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join("; ");
  return `${start}<meta http-equiv="Content-Security-Policy" content="${policy}"/>${html.slice(start.length)}`;
}

/** Writes the policy into every page under siteDir, once all of them can have one. */
export async function writePolicies(siteDir: string): Promise<string[]> {
  const pages = (await readdir(siteDir, { recursive: true })).filter((name) => name.endsWith(".html"));
  if (pages.length === 0) throw new Error(`There are no pages in ${siteDir}; build the site first.`);

  const ready = new Map<string, string>();
  for (const page of pages) {
    try {
      ready.set(page, addPolicy(await readFile(join(siteDir, page), "utf8")));
    } catch (error) {
      throw new Error(`${page} ${(error as Error).message}`);
    }
  }
  for (const [page, html] of ready) await writeFile(join(siteDir, page), html);
  return pages;
}
