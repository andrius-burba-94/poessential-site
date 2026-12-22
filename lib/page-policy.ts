// Writes each exported page's Content-Security-Policy (docs/PLAN.md, step 7): a meta tag directly
// after <meta charset>, listing the SHA-256 of that page's inline scripts. Every failure throws one
// sentence saying what went wrong; the caller (scripts/page-policy.ts) prints it and exits 1.
//
// The reader below follows the browser's rules for tags, comments and scripts. Where a browser's
// reading would depend on error recovery or context, it refuses the page instead of guessing.

import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const DOCTYPE = "<!DOCTYPE html>";
/** The start every exported page must have; the policy goes right after it. */
const PAGE_START = /^<!DOCTYPE html><html(?: [a-z-]+="[^"<>]*")*><head><meta charset="utf-8"\/?>/i;
/** A policy tag as this file writes it. */
const POLICY_TAG = /^<meta http-equiv="Content-Security-Policy" content="([^"]*)"\/>/;

const TAG_NAME = /<(\/?)([a-z][^\t\n\f />]*)/iy;
// One attribute: its name, then optionally a double-quoted, single-quoted or bare value.
const ATTRIBUTE =
  /[\t\n\f /]*([^\t\n\f />=]+)(?:[\t\n\f ]*=[\t\n\f ]*(?:"([^"]*)"|'([^']*)'|([^\t\n\f "'`=<>]+)(?=[\t\n\f >])))?/y;
const TAG_END = /[\t\n\f /]*>/y;

/** The policy blocks these outright (default-src 'none'). */
const BLOCKED_TAGS = new Set(["iframe", "frame", "object", "embed"]);
/** Browsers read what is inside these differently depending on settings or context. */
const UNCLEAR_TAGS = new Set(["noscript", "noembed", "noframes", "xmp", "plaintext", "math"]);
const LINK_ATTRIBUTES = new Set(["href", "xlink:href", "src", "action", "formaction"]);

/** Undoes the character references that could disguise a value; others are left as they are. */
function decode(value: string): string {
  const named: Record<string, string> = { colon: ":", Tab: "\t", NewLine: "\n" };
  return value
    .replace(/&#(?:x([0-9a-f]+)|([0-9]+));?/gi, (whole, hex, dec) => {
      const code = hex ? parseInt(hex, 16) : parseInt(dec, 10);
      return code <= 0x10ffff ? String.fromCodePoint(code) : whole;
    })
    .replace(/&(colon|Tab|NewLine);/g, (_, name) => named[name]);
}

/** Refuses a tag the policy would block, or one that carries a policy of its own. */
function checkTag(tag: string, attributes: Map<string, string>): void {
  if (tag === "style") throw new Error("has an inline <style> block, which the policy would block");
  if (BLOCKED_TAGS.has(tag)) throw new Error(`has an <${tag}> tag, which the policy would block`);
  if (UNCLEAR_TAGS.has(tag)) {
    throw new Error(`has a <${tag}> tag, whose contents cannot be read unambiguously`);
  }
  for (const [name, value] of attributes) {
    if (name === "style" || name.startsWith("on")) {
      throw new Error(`has a ${name}= attribute on a <${tag}> tag, which the policy would block`);
    }
    // Browsers ignore spaces and control characters here, so they are dropped before comparing.
    const plain = decode(value).replace(/[\0-\x20]/g, "").toLowerCase();
    if (LINK_ATTRIBUTES.has(name) && plain.startsWith("javascript:")) {
      throw new Error(`has a javascript: link on a <${tag}> tag, which the policy would block`);
    }
    if (name === "http-equiv" && plain === "content-security-policy") {
      throw new Error("has another Content-Security-Policy tag besides the one this step writes");
    }
  }
}

/** The exact contents of every inline script; throws for anything the policy would block. */
function readInlineScripts(html: string): string[] {
  const scripts: string[] = [];
  let svgDepth = 0;
  let at = DOCTYPE.length;
  const unclear = (what: string) => {
    const line = html.slice(0, at).split("\n").length;
    const near = JSON.stringify(html.slice(at, at + 40));
    return new Error(`has ${what} that cannot be read unambiguously (line ${line}, near ${near})`);
  };
  /** Runs a sticky pattern at the current place and moves past it when it matches. */
  const take = (pattern: RegExp) => {
    pattern.lastIndex = at;
    const match = pattern.exec(html);
    if (match) at = pattern.lastIndex;
    return match;
  };

  while ((at = html.indexOf("<", at)) !== -1) {
    if (html.startsWith("<!--", at)) {
      const end = html.indexOf("-->", at + 4);
      const body = html.slice(at + 4, end);
      // Browsers also end a comment at "--!>", "<!-->" and "<!--->".
      if (end === -1 || /^-?>|--!>/.test(body)) throw unclear("a comment");
      at = end + 3;
      continue;
    }
    const opening = take(TAG_NAME);
    if (!opening) {
      // "<" before anything but a letter, "/", "!" or "?" is plain text.
      if (/[/!?]/.test(html[at + 1] ?? "")) throw unclear("markup");
      at += 1;
      continue;
    }
    const isEnd = opening[1] === "/";
    const tag = opening[2].toLowerCase();

    const attributes = new Map<string, string>();
    let close = take(TAG_END);
    while (!close) {
      const attribute = take(ATTRIBUTE);
      const name = attribute?.[1].toLowerCase();
      if (!attribute || !name || attributes.has(name)) throw unclear(`a <${tag}> tag`);
      attributes.set(name, attribute[2] ?? attribute[3] ?? attribute[4] ?? "");
      close = take(TAG_END);
    }
    if (isEnd) {
      if (tag === "svg") svgDepth = Math.max(0, svgDepth - 1);
      continue;
    }
    checkTag(tag, attributes);
    if (tag === "svg" && !close[0].endsWith("/>")) svgDepth += 1;

    if (tag === "script" || tag === "title" || tag === "textarea") {
      // What follows is text up to the matching end tag, not markup.
      const length = html.slice(at).search(new RegExp(`</${tag}[\\t\\n\\f />]`, "i"));
      const text = html.slice(at, at + length);
      if (length === -1) throw unclear(`a <${tag}> without an end`);
      if (tag === "script") {
        // Inside an SVG the rules differ; and after "<!--", a "<script" changes where it ends.
        if (svgDepth > 0 || /<!--[^]*<script/i.test(text)) throw unclear("a script");
        if (!attributes.has("src")) scripts.push(text);
      } else if (text.includes("<")) {
        throw unclear(`a <${tag}>`);
      }
      at += length;
    }
  }
  return scripts;
}

const sha256 = (text: string) => createHash("sha256").update(text, "utf8").digest("base64");

/** Splits a page around its policy, and works out the policy its inline scripts need. */
function inspect(html: string) {
  const start = PAGE_START.exec(html)?.[0];
  if (!start) {
    throw new Error('does not start with <!DOCTYPE html>, <html>, <head> and <meta charset="utf-8">');
  }
  if (/[\0\r]/.test(html)) {
    throw new Error("contains a carriage return or null character, which browsers change before hashing");
  }
  const found = POLICY_TAG.exec(html.slice(start.length));
  const rest = html.slice(start.length + (found?.[0].length ?? 0));
  const scripts = readInlineScripts(start + rest);
  const hashes = new Set(scripts.map((script) => `'sha256-${sha256(script)}'`));
  const policy = [
    "default-src 'none'",
    ["script-src 'self'", ...hashes].join(" "),
    "style-src 'self'",
    "img-src 'self'",
    "font-src 'self'",
    // The router fetches page data from the site itself.
    "connect-src 'self'",
    "base-uri 'self'",
    "form-action 'none'",
  ].join("; ");
  return { start, found: found?.[1], rest, policy, scripts: scripts.length };
}

/** The page with its policy in place; an earlier policy from this file is replaced. */
export function addPolicy(html: string): string {
  const { start, rest, policy } = inspect(html);
  return `${start}<meta http-equiv="Content-Security-Policy" content="${policy}"/>${rest}`;
}

export interface CheckedPage {
  /** Path inside the site folder, with forward slashes. */
  page: string;
  /** Number of inline scripts. */
  scripts: number;
  /** Length of the policy in bytes. */
  bytes: number;
}

/** Throws unless the page carries exactly the policy its inline scripts need. */
export function checkPolicy(html: string): Omit<CheckedPage, "page"> {
  const { found, policy, scripts } = inspect(html);
  if (found === undefined) throw new Error("has no Content-Security-Policy after its <meta charset>");
  if (found !== policy) throw new Error("has a Content-Security-Policy that does not match its inline scripts");
  return { scripts, bytes: Buffer.byteLength(policy) };
}

/** Writes the policy into every page under siteDir. All pages are checked before any is written. */
export async function writePolicies(siteDir: string): Promise<CheckedPage[]> {
  const names = await readdir(siteDir, { recursive: true }).catch(() => {
    throw new Error(`The site folder ${siteDir} cannot be read; build the site first.`);
  });
  const pages = names.filter((name) => /\.html?$/i.test(name)).map((name) => name.replaceAll("\\", "/"));
  if (pages.length === 0) throw new Error(`There are no pages in ${siteDir}; build the site first.`);
  pages.sort();

  const read = async (page: string) => {
    const bytes = await readFile(join(siteDir, page));
    // Strict: a byte that is not valid UTF-8 would be hashed differently from what a browser sees.
    try {
      return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
    } catch {
      throw new Error("is not valid UTF-8");
    }
  };
  const named = async <T>(page: string, work: () => Promise<T>): Promise<T> => {
    try {
      return await work();
    } catch (error) {
      throw new Error(`${page} ${(error as Error).message}.`);
    }
  };

  const written = new Map<string, string>();
  for (const page of pages) await named(page, async () => written.set(page, addPolicy(await read(page))));
  for (const [page, html] of written) await writeFile(join(siteDir, page), html, "utf8");

  const checked: CheckedPage[] = [];
  for (const page of pages) {
    checked.push(await named(page, async () => ({ page, ...checkPolicy(await read(page)) })));
  }
  return checked;
}
