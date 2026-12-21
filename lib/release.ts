// Turns GitHub release data (trimmed from the API, see data/release.fixture.json) into what the
// pages show. Step 3 replaces the fixture with a build-time request and adds the fail-closed checks.

export interface RawAsset {
  name: string;
  size: number;
  digest: string;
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

function download(raw: RawRelease, name: string): Download {
  const asset = raw.assets.find((a) => a.name === name);
  if (!asset) throw new Error(`Release ${raw.tag_name} has no ${name}`);
  const match = /^sha256:([0-9a-f]{64})$/.exec(asset.digest);
  if (!match) throw new Error(`${name} in ${raw.tag_name} has no valid sha256 digest`);
  return {
    name,
    url: `${REPO}/releases/download/${encodeURIComponent(raw.tag_name)}/${encodeURIComponent(name)}`,
    size: asset.size,
    sha256: match[1],
  };
}

export function parseRelease(raw: RawRelease): Release {
  return {
    tag: raw.tag_name,
    version: raw.tag_name.replace(/^v/, ""),
    date: formatDate(raw.published_at),
    windows: download(raw, WINDOWS_FILE),
    linux: download(raw, LINUX_FILE),
  };
}
