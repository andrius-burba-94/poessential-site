// Build-time request for the latest PoEssential release, and the step that writes
// data/release.json. Every failure throws one sentence saying what went wrong; the caller
// (scripts/release-data.ts) prints it and stops the build. There is no fallback: a build that
// cannot read a valid release must fail, so the previous deploy stays live.

import { mkdir, rm, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { checkRelease, type RawRelease } from "./release.ts";

export const LATEST_RELEASE_API =
  "https://api.github.com/repos/andrius-burba-94/PoEssential/releases/latest";
const USER_AGENT = "poessential-site-build (+https://github.com/andrius-burba-94/poessential-site)";
export const TIMEOUT_MS = 15_000;
/** A real answer is about 20 KB; anything over this is refused. */
export const MAX_BYTES = 1024 * 1024;
const WHAT = "the latest PoEssential release";

export interface FetchOptions {
  /** The fetch to use; tests pass a fake one. */
  fetch?: typeof globalThis.fetch;
  /** Sent as a bearer token when set. Never printed or written anywhere. */
  token?: string;
  timeoutMs?: number;
}

/** A failure already worded for the reader, passed through without rewording. */
class ReleaseFetchError extends Error {}

const tooLarge = () =>
  new ReleaseFetchError(`GitHub's answer for ${WHAT} is larger than 1 MB, so it was refused.`);

/** "after 21:00 UTC", "in 60 seconds" or "later", following GitHub's own advice. */
function whenToRetry(headers: Headers): string {
  const retry = headers.get("retry-after");
  if (retry && /^\d+$/.test(retry)) return `in ${retry} seconds`;
  const reset = Number(headers.get("x-ratelimit-reset"));
  if (Number.isSafeInteger(reset) && reset > 0) {
    // Rounded up to the whole minute, so the time given is never too early.
    const minute = Math.ceil(reset / 60) * 60;
    return `after ${new Date(minute * 1000).toISOString().slice(11, 16)} UTC`;
  }
  return "later";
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

/** Reads the body as text, refusing it as soon as it passes MAX_BYTES. */
async function readLimited(response: Response): Promise<string> {
  const declared = response.headers.get("content-length");
  if (declared !== null && Number(declared) > MAX_BYTES) {
    await response.body?.cancel().catch(() => {});
    throw tooLarge();
  }
  if (!response.body) return "";
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BYTES) {
      await reader.cancel().catch(() => {});
      throw tooLarge();
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

function refusal(response: Response, tokenSent: boolean): ReleaseFetchError | undefined {
  if (isRateLimited(response)) {
    return new ReleaseFetchError(
      `GitHub's API rate limit is used up (HTTP ${response.status}), so ${WHAT} could not be read. ` +
        `Try again ${whenToRetry(response.headers)}` +
        (tokenSent ? " (this is the token's own limit)." : "; or set GITHUB_TOKEN."),
    );
  }
  if (response.status === 401) {
    return new ReleaseFetchError(`GitHub refused the GITHUB_TOKEN (HTTP 401) when asked for ${WHAT}.`);
  }
  if (response.status === 404) {
    return new ReleaseFetchError(
      "The PoEssential repository has no published full release (drafts and prereleases don't count), so there is nothing to show.",
    );
  }
  if (response.status !== 200) {
    const statusText = response.statusText ? ` ${response.statusText}` : "";
    return new ReleaseFetchError(`GitHub answered HTTP ${response.status}${statusText} when asked for ${WHAT}.`);
  }
  return undefined;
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

  let text: string;
  try {
    // The signal covers reading the body as well as the response headers.
    const response = await doFetch(LATEST_RELEASE_API, {
      headers,
      signal: AbortSignal.timeout(timeoutMs),
    });
    const refused = refusal(response, Boolean(options.token));
    if (refused) {
      await response.body?.cancel().catch(() => {});
      throw refused;
    }
    text = await readLimited(response);
  } catch (error) {
    if (error instanceof ReleaseFetchError) throw error;
    const name = (error as { name?: unknown })?.name;
    if (name === "TimeoutError" || name === "AbortError") {
      throw new Error(`GitHub did not answer within ${timeoutMs / 1000} seconds when asked for ${WHAT}.`);
    }
    throw new Error(`Could not reach GitHub to read ${WHAT} (${networkReason(error)}).`);
  }

  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`GitHub's answer for ${WHAT} is not valid JSON.`);
  }
}

export interface UpdateOptions extends FetchOptions {
  /** Folders removed before the request, such as an earlier out/, so no old site outlives a failure. */
  removeFirst?: string[];
}

/**
 * Fetches and checks the latest release, then writes the trimmed result to outFile. The old
 * outFile and every removeFirst folder are deleted before the request, so a failed run never
 * leaves stale release data or an older built site behind.
 */
export async function updateReleaseData(
  outFile: string,
  options: UpdateOptions = {},
): Promise<RawRelease> {
  await rm(outFile, { force: true });
  for (const dir of options.removeFirst ?? []) await rm(dir, { recursive: true, force: true });
  const release = checkRelease(await fetchLatestRelease(options));
  await mkdir(dirname(outFile), { recursive: true });
  await writeFile(outFile, `${JSON.stringify(release, null, 2)}\n`, "utf8");
  return release;
}
