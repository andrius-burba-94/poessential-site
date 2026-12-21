import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { LATEST_RELEASE_API, fetchLatestRelease, updateReleaseData } from "./release-fetch.ts";
import { parseRelease } from "./release.ts";

function recordedText(name: string): string {
  return readFileSync(new URL(`../test-data/release/${name}`, import.meta.url), "utf8");
}

interface Call {
  url: string;
  headers: Headers;
  signal: AbortSignal | null | undefined;
}

/** A fake fetch that records each call and answers with `respond`. */
function fakeFetch(respond: (call: Call) => Response | Promise<Response>) {
  const calls: Call[] = [];
  const fn = (async (input: string | URL | Request, init?: RequestInit) => {
    const call = { url: String(input), headers: new Headers(init?.headers), signal: init?.signal };
    calls.push(call);
    return respond(call);
  }) as typeof globalThis.fetch;
  return { fn, calls };
}

const ok = () =>
  fakeFetch(() => new Response(recordedText("latest-v0.9.25.json"), { status: 200 }));

function scratch(): { dir: string; file: string; [Symbol.dispose](): void } {
  const dir = mkdtempSync(join(tmpdir(), "release-data-"));
  return { dir, file: join(dir, "data", "release.json"), [Symbol.dispose]: () => rmSync(dir, { recursive: true, force: true }) };
}

test("asks the GitHub API for the latest release with the expected headers and no token", async () => {
  const { fn, calls } = ok();
  const raw = await fetchLatestRelease({ fetch: fn });
  assert.equal(parseRelease(raw).tag, "v0.9.25");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://api.github.com/repos/andrius-burba-94/PoEssential/releases/latest");
  assert.equal(calls[0].url, LATEST_RELEASE_API);
  assert.equal(calls[0].headers.get("accept"), "application/vnd.github+json");
  assert.equal(calls[0].headers.get("x-github-api-version"), "2022-11-28");
  assert.match(calls[0].headers.get("user-agent") ?? "", /^poessential-site-build /);
  assert.equal(calls[0].headers.has("authorization"), false);
  assert.ok(calls[0].signal, "the request has a timeout signal");
});

test("sends the token as a bearer token only when one is given", async () => {
  const { fn, calls } = ok();
  await fetchLatestRelease({ fetch: fn, token: "test-token-value" });
  assert.equal(calls[0].headers.get("authorization"), "Bearer test-token-value");
  await fetchLatestRelease({ fetch: fn, token: "" });
  assert.equal(calls[1].headers.has("authorization"), false);
});

test("rate-limited: the recorded 403 with x-ratelimit-remaining 0 fails and says so", async () => {
  const recorded = JSON.parse(recordedText("rate-limited-403.json"));
  const { fn } = fakeFetch(
    () => new Response(recorded.body, { status: recorded.status, statusText: recorded.statusText, headers: recorded.headers }),
  );
  await assert.rejects(fetchLatestRelease({ fetch: fn }), {
    message:
      "GitHub's API rate limit is used up (HTTP 403, x-ratelimit-remaining 0), so the latest PoEssential " +
      "release could not be read; it resets at 21:00:00 UTC, or set GITHUB_TOKEN.",
  });
});

test("rate-limited: 429, and 403 with retry-after (secondary limit), fail as rate limits", async () => {
  const tooMany = fakeFetch(() => new Response("{}", { status: 429, headers: { "retry-after": "60" } }));
  await assert.rejects(fetchLatestRelease({ fetch: tooMany.fn }), {
    message:
      "GitHub's API rate limit is used up (HTTP 429, x-ratelimit-remaining not sent), so the latest " +
      "PoEssential release could not be read; GitHub asks to wait 60 seconds, or set GITHUB_TOKEN.",
  });
  const secondary = fakeFetch(() => new Response("{}", { status: 403, headers: { "retry-after": "30" } }));
  await assert.rejects(fetchLatestRelease({ fetch: secondary.fn }), /rate limit is used up \(HTTP 403/);
});

test("other HTTP errors fail with the status", async () => {
  const forbidden = fakeFetch(
    () => new Response("{}", { status: 403, statusText: "Forbidden", headers: { "x-ratelimit-remaining": "4999" } }),
  );
  await assert.rejects(fetchLatestRelease({ fetch: forbidden.fn }), {
    message: "GitHub answered HTTP 403 Forbidden when asked for the latest PoEssential release.",
  });
  const notFound = fakeFetch(() => new Response('{"message":"Not Found"}', { status: 404, statusText: "Not Found" }));
  await assert.rejects(fetchLatestRelease({ fetch: notFound.fn }), {
    message: "GitHub answered HTTP 404 Not Found when asked for the latest PoEssential release.",
  });
  const serverError = fakeFetch(() => new Response("", { status: 502 }));
  await assert.rejects(fetchLatestRelease({ fetch: serverError.fn }), {
    message: "GitHub answered HTTP 502 when asked for the latest PoEssential release.",
  });
});

test("a refused token fails without showing the token", async () => {
  const { fn } = fakeFetch(() => new Response('{"message":"Bad credentials"}', { status: 401 }));
  await assert.rejects(fetchLatestRelease({ fetch: fn, token: "test-token-value" }), (error: Error) => {
    assert.equal(error.message, "GitHub refused the GITHUB_TOKEN (HTTP 401) when asked for the latest PoEssential release.");
    assert.ok(!error.message.includes("test-token-value"));
    return true;
  });
});

test("network error fails with the reason", async () => {
  const { fn } = fakeFetch(() => {
    throw new TypeError("fetch failed", { cause: Object.assign(new Error("getaddrinfo ENOTFOUND api.github.com"), { code: "ENOTFOUND" }) });
  });
  await assert.rejects(fetchLatestRelease({ fetch: fn }), {
    message: "Could not reach GitHub to read the latest PoEssential release (ENOTFOUND).",
  });
});

test("timeout fails with a clear message", async () => {
  // Never answers until the request's own timeout signal fires.
  const { fn } = fakeFetch(
    ({ signal }) =>
      new Promise<Response>((_, reject) => signal?.addEventListener("abort", () => reject(signal.reason))),
  );
  await assert.rejects(fetchLatestRelease({ fetch: fn, timeoutMs: 50 }), {
    message: "GitHub did not answer within 0.05 seconds when asked for the latest PoEssential release.",
  });
});

test("invalid JSON fails", async () => {
  for (const body of ["<html>Unicorn!</html>", "", '{"tag_name":"v0.9.25",']) {
    const { fn } = fakeFetch(() => new Response(body, { status: 200 }));
    await assert.rejects(fetchLatestRelease({ fetch: fn }), {
      message: "GitHub's answer for the latest PoEssential release is not valid JSON.",
    });
  }
});

test("updateReleaseData writes only the checked, trimmed release", async () => {
  using dir = scratch();
  const release = await updateReleaseData(dir.file, { fetch: ok().fn });
  const written = JSON.parse(readFileSync(dir.file, "utf8"));
  assert.deepEqual(written, release);
  assert.deepEqual(written.assets.map((a: { name: string }) => a.name), ["PoEssential-Setup.exe", "PoEssential-x86_64.AppImage"]);
  assert.equal(parseRelease(written).windows.sha256, "d1ed88ee3426aa64585350a714d92d2bb6e9fe26464955c75ec949869d9d12b4");
  assert.equal(existsSync(`${dir.file}.partial`), false);
});

test("updateReleaseData removes old release data and writes nothing when the release is bad", async () => {
  using dir = scratch();
  await updateReleaseData(dir.file, { fetch: ok().fn });
  const raw = JSON.parse(recordedText("latest-v0.9.25.json"));
  raw.prerelease = true;
  const { fn } = fakeFetch(() => new Response(JSON.stringify(raw), { status: 200 }));
  await assert.rejects(updateReleaseData(dir.file, { fetch: fn }), /is a prerelease/);
  assert.equal(existsSync(dir.file), false, "stale data/release.json was left behind");
});

test("updateReleaseData removes old release data when GitHub cannot be reached", async () => {
  using dir = scratch();
  await updateReleaseData(dir.file, { fetch: ok().fn });
  writeFileSync(dir.file, "stale");
  const { fn } = fakeFetch(() => {
    throw new TypeError("fetch failed");
  });
  await assert.rejects(updateReleaseData(dir.file, { fetch: fn }), /Could not reach GitHub/);
  assert.equal(existsSync(dir.file), false);
});
