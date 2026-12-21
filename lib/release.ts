// The strict, pure parser for GitHub release data. It decides which files the site links to and
// which checksums it shows, so it fails closed: anything unexpected throws, with one sentence that
// says what is wrong and in which release. No network or file access here; see
// lib/release-fetch.ts for the request and scripts/release-data.ts for the build step.

/** A release as stored in data/release.json: the API response trimmed to what the site uses. */
export interface RawAsset {
  name: string;
  size: number;
  digest: string;
  state: string;
}

export interface RawRelease {
  tag_name: string;
  published_at: string;
  draft: boolean;
  prerelease: boolean;
  assets: RawAsset[];
}

export interface Download {
  name: string;
  url: string;
  size: number;
  sha256: string;
}

export interface Release {
  tag: string;
  version: string;
  date: string;
  windows: Download;
  linux: Download;
}

const REPO = "https://github.com/andrius-burba-94/PoEssential";
export const WINDOWS_FILE = "PoEssential-Setup.exe";
export const LINUX_FILE = "PoEssential-x86_64.AppImage";
const FILES = [WINDOWS_FILE, LINUX_FILE] as const;

const TAG = /^v\d+\.\d+\.\d+$/;
const DIGEST = /^sha256:([0-9a-f]{64})$/;
// GitHub writes dates as "2026-12-21T19:02:48Z": UTC, whole seconds.
const TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** "2026-12-20T22:37:19Z" becomes "20 December 2026", as a UTC date (decision 26). */
export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) throw new Error(`Release date is not a date: ${iso}`);
  return dateFormat.format(date);
}

/** The first 8 and last 8 hex digits, joined by an ellipsis. */
export function shortSha(sha256: string): string {
  return `${sha256.slice(0, 8)}…${sha256.slice(-8)}`;
}

/** A value from the response, quoted and cut short, safe to put in an error message. */
function show(value: unknown): string {
  const text = value === undefined ? "nothing" : JSON.stringify(value);
  return text.length > 80 ? `${text.slice(0, 77)}...` : text;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidTimestamp(value: unknown): value is string {
  if (typeof value !== "string" || !TIMESTAMP.test(value)) return false;
  const date = new Date(value);
  // Round-tripping rejects dates that do not exist, such as 31 February.
  return !Number.isNaN(date.getTime()) && date.toISOString() === value.replace("Z", ".000Z");
}

function checkAsset(raw: Record<string, unknown>, name: string, tag: string): RawAsset {
  const where = `${name} in release ${tag}`;
  if (raw.state !== "uploaded") {
    throw new Error(`${where} is not fully uploaded (state ${show(raw.state)}).`);
  }
  const size = raw.size;
  if (typeof size !== "number" || !Number.isSafeInteger(size) || size <= 0) {
    throw new Error(`${where} has size ${show(size)}, which is not a positive whole number of bytes.`);
  }
  const digest = raw.digest;
  if (digest === undefined || digest === null || digest === "") {
    throw new Error(`${where} has no digest, so the site cannot show its SHA-256.`);
  }
  if (typeof digest !== "string" || !DIGEST.test(digest)) {
    throw new Error(
      `${where} has digest ${show(digest)}, which is not "sha256:" followed by 64 lowercase hex digits.`,
    );
  }
  return { name, size, digest, state: "uploaded" };
}

/**
 * Checks a release from the GitHub API (or data/release.json) and returns it trimmed to what the
 * site uses: the tag, the date, the two flags and the two download files. Throws on anything else.
 */
export function checkRelease(raw: unknown): RawRelease {
  if (!isObject(raw)) {
    throw new Error("The latest PoEssential release data is not a JSON object.");
  }
  const tag = raw.tag_name;
  if (typeof tag !== "string" || !TAG.test(tag)) {
    throw new Error(`The latest PoEssential release has tag ${show(tag)}, which is not of the form v1.2.3.`);
  }
  const release = `Release ${tag}`;
  if (typeof raw.draft !== "boolean" || typeof raw.prerelease !== "boolean") {
    throw new Error(`${release} does not say whether it is a draft or a prerelease.`);
  }
  if (raw.draft) {
    throw new Error(`${release} is a draft; the site only links to published releases.`);
  }
  if (raw.prerelease) {
    throw new Error(`${release} is a prerelease; the site only links to full releases.`);
  }
  if (!isValidTimestamp(raw.published_at)) {
    throw new Error(
      `${release} has published_at ${show(raw.published_at)}, which is not a valid UTC date and time.`,
    );
  }
  if (!Array.isArray(raw.assets)) {
    throw new Error(`${release} has no list of files.`);
  }
  const assets: unknown[] = raw.assets;
  if (!assets.every((a) => isObject(a) && typeof a.name === "string")) {
    throw new Error(`${release} lists a file entry that is not an object with a name.`);
  }
  const entries = assets as Record<string, unknown>[];
  const checked = FILES.map((name) => {
    const matches = entries.filter((a) => a.name === name);
    if (matches.length === 0) throw new Error(`${release} has no ${name}.`);
    if (matches.length > 1) {
      throw new Error(`${release} lists ${name} ${matches.length} times; it must appear exactly once.`);
    }
    return checkAsset(matches[0], name, tag);
  });
  return {
    tag_name: tag,
    published_at: raw.published_at,
    draft: false,
    prerelease: false,
    assets: checked,
  };
}

function download(asset: RawAsset, tag: string): Download {
  return {
    name: asset.name,
    // Built only from the checked tag and the fixed file names, never from URLs in the response.
    url: `${REPO}/releases/download/${tag}/${asset.name}`,
    size: asset.size,
    sha256: asset.digest.slice("sha256:".length),
  };
}

/** Checks a release (see checkRelease) and turns it into what the pages show. */
export function parseRelease(raw: unknown): Release {
  const release = checkRelease(raw);
  const [windows, linux] = release.assets;
  return {
    tag: release.tag_name,
    version: release.tag_name.slice(1),
    date: formatDate(release.published_at),
    windows: download(windows, release.tag_name),
    linux: download(linux, release.tag_name),
  };
}
