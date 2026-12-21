// Build-time request for the latest PoEssential release, and the step that writes
// data/release.json. Every failure throws one sentence saying what went wrong; the caller
// (scripts/release-data.ts) prints it and stops the build. There is no fallback: a build that
// cannot read a valid release must fail, so the previous deploy stays live.

import { mkdir, rename, rm, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { checkRelease, type RawRelease } from "./release.ts";

export const LATEST_RELEASE_API =
  "https://api.github.com/repos/andrius-burba-94/PoEssential/releases/latest";
const USER_AGENT = "poessential-site-build (+https://github.com/andrius-burba-94/poessential-site)";
export const TIMEOUT_MS = 15_000;
const WHAT = "the latest PoEssential release";

export interface FetchOptions {
  /** The fetch to use; tests pass a fake one. */
  fetch?: typeof globalThis.fetch;
  /** Sent as a bearer token when set. Never printed or written anywhere. */
  token?: string;
  timeoutMs?: number;
}

function rateLimitText(headers: Headers): string {
  const reset = Number(headers.get("x-ratelimit-reset"));
  if (Number.isSafeInteger(reset) && reset > 0) {
    return `it resets at ${new Date(reset * 1000).toISOString().slice(11, 19)} UTC`;
  }
  const retry = headers.get("retry-after");
  if (retry && /^\d+$/.test(retry)) return `GitHub asks to wait ${retry} seconds`;
  return "try again later";
}

function isRateLimited(response: Response): boolean {
  if (response.status === 429) return true;
  if (response.status !== 403) return false;
  // A 403 is a rate limit when the allowance is used up, or GitHub asks to wait (secondary limit).
  return (
    response.headers.get("x-ratelimit-remaining") === "0" || response.headers.has("retry-after")
  );
}

function networkReason(error: unknown): string {
  const cause = (error as { cause?: { code?: unknown; message?: unknown } })?.cause;
  if (cause && typeof cause.code === "string") return cause.code;
  if (cause && typeof cause.message === "string") return cause.message;
  return error instanceof Error ? error.message : String(error);
}

/** Requests the latest release from the GitHub API and returns the parsed, unchecked JSON. */
export async function fetchLatestRelease(options: FetchOptions = {}): Promise<unknown> {
  const doFetch = options.fetch ?? globalThis.fetch;
  const timeoutMs = options.timeoutMs ?? TIMEOUT_MS;
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": USER_AGENT,
  };
  if (options.token) headers.Authorization = `Bearer ${options.token}`;

  let response: Response;
  let text: string;
  try {
    // The signal covers reading the body as well as the response headers.
    response = await doFetch(LATEST_RELEASE_API, {
      headers,
      signal: AbortSignal.timeout(timeoutMs),
    });
    text = await response.text();
  } catch (error) {
    const name = (error as { name?: unknown })?.name;
    if (name === "TimeoutError" || name === "AbortError") {
      throw new Error(`GitHub did not answer within ${timeoutMs / 1000} seconds when asked for ${WHAT}.`);
    }
    throw new Error(`Could not reach GitHub to read ${WHAT} (${networkReason(error)}).`);
  }

  if (isRateLimited(response)) {
    throw new Error(
      `GitHub's API rate limit is used up (HTTP ${response.status}, ` +
        `x-ratelimit-remaining ${response.headers.get("x-ratelimit-remaining") ?? "not sent"}), ` +
        `so ${WHAT} could not be read; ${rateLimitText(response.headers)}, or set GITHUB_TOKEN.`,
    );
  }
  if (response.status === 401) {
    throw new Error(`GitHub refused the GITHUB_TOKEN (HTTP 401) when asked for ${WHAT}.`);
  }
  if (response.status !== 200) {
    const statusText = response.statusText ? ` ${response.statusText}` : "";
    throw new Error(`GitHub answered HTTP ${response.status}${statusText} when asked for ${WHAT}.`);
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`GitHub's answer for ${WHAT} is not valid JSON.`);
  }
}

/**
 * Fetches and checks the latest release, then writes the trimmed result to outFile. Any earlier
 * outFile is removed first, so a failed run never leaves stale release data behind.
 */
export async function updateReleaseData(
  outFile: string,
  options: FetchOptions = {},
): Promise<RawRelease> {
  await rm(outFile, { force: true });
  const release = checkRelease(await fetchLatestRelease(options));
  await mkdir(dirname(outFile), { recursive: true });
  const partial = `${outFile}.partial`;
  await writeFile(partial, `${JSON.stringify(release, null, 2)}\n`, "utf8");
  await rename(partial, outFile);
  return release;
}
