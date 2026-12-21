import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkRelease, formatDate, parseRelease, shortSha } from "./release.ts";

type Json = Record<string, unknown> & { assets: Record<string, unknown>[] };

function recorded(name: string): Json {
  return JSON.parse(readFileSync(new URL(`../test-data/release/${name}`, import.meta.url), "utf8"));
}

/** The recorded v0.9.25 response, with one asset changed by `change` (or removed if it returns null). */
function withAsset(file: string, change: (a: Record<string, unknown>) => Record<string, unknown> | null): Json {
  const raw = recorded("latest-v0.9.25.json");
  const assets = raw.assets.flatMap((a): Record<string, unknown>[] => {
    if (a.name !== file) return [a];
    const changed = change({ ...a });
    return changed ? [changed] : [];
  });
  return { ...raw, assets };
}

const REPO = "https://github.com/andrius-burba-94/PoEssential";
const WIN = "PoEssential-Setup.exe";
const LINUX = "PoEssential-x86_64.AppImage";

test("formatDate gives day, month name and year", () => {
  assert.equal(formatDate("2026-12-20T22:37:19Z"), "20 December 2026");
  assert.equal(formatDate("2027-01-05T00:00:00Z"), "5 January 2027");
});

test("formatDate uses the UTC date, not the local one", () => {
  assert.equal(formatDate("2026-12-31T23:59:59Z"), "31 December 2026");
  assert.equal(formatDate("2027-01-01T00:00:00Z"), "1 January 2027");
});

test("formatDate rejects a value that is not a date", () => {
  assert.throws(() => formatDate("soon"), /not a date/);
});

test("shortSha keeps the first and last 8 digits", () => {
  const sha = "27df03e63a026e3f6eec4d60af8d8593c0edb0d19082cfc99bc43b2d5f678705";
  assert.equal(shortSha(sha), "27df03e6…5f678705");
});

test("normal: the recorded v0.9.25 response gives the version, UTC date, sizes, checksums and links", () => {
  const release = parseRelease(recorded("latest-v0.9.25.json"));
  assert.deepEqual(release, {
    tag: "v0.9.25",
    version: "0.9.25",
    date: "21 December 2026",
    windows: {
      name: WIN,
      url: `${REPO}/releases/download/v0.9.25/${WIN}`,
      size: 135725227,
      sha256: "d1ed88ee3426aa64585350a714d92d2bb6e9fe26464955c75ec949869d9d12b4",
    },
    linux: {
      name: LINUX,
      url: `${REPO}/releases/download/v0.9.25/${LINUX}`,
      size: 141488904,
      sha256: "b2e87276371a31e64061896bfd67821c221a4283af973e6604b2b790157dfa1d",
    },
  });
});

test("normal: the recorded v0.9.23 response parses too", () => {
  const release = parseRelease(recorded("latest-v0.9.23.json"));
  assert.equal(release.version, "0.9.23");
  assert.equal(release.date, "20 December 2026");
  assert.equal(release.windows.sha256, "27df03e63a026e3f6eec4d60af8d8593c0edb0d19082cfc99bc43b2d5f678705");
  assert.equal(release.linux.sha256, "e1af040c73d438a21744d7d268a6449a76368927937ce102d11f67879a95562f");
});

test("checkRelease trims to the two files, and its output parses to the same release", () => {
  const raw = recorded("latest-v0.9.25.json");
  const trimmed = checkRelease(raw);
  assert.deepEqual(Object.keys(trimmed).sort(), ["assets", "draft", "prerelease", "published_at", "tag_name"]);
  assert.deepEqual(trimmed.assets.map((a) => a.name), [WIN, LINUX]);
  assert.deepEqual(parseRelease(JSON.parse(JSON.stringify(trimmed))), parseRelease(raw));
});

test("download links ignore the URLs in the response and use only the tag and fixed names", () => {
  const raw = withAsset(WIN, (a) => ({ ...a, browser_download_url: "https://example.com/evil.exe" }));
  assert.equal(parseRelease(raw).windows.url, `${REPO}/releases/download/v0.9.25/${WIN}`);
});

test("missing Windows file fails", () => {
  assert.throws(() => parseRelease(withAsset(WIN, () => null)), {
    message: "Release v0.9.25 has no PoEssential-Setup.exe.",
  });
});

test("missing Linux file fails", () => {
  assert.throws(() => parseRelease(withAsset(LINUX, () => null)), {
    message: "Release v0.9.25 has no PoEssential-x86_64.AppImage.",
  });
});

test("a file listed twice fails", () => {
  const raw = recorded("latest-v0.9.25.json");
  raw.assets.push({ ...raw.assets.find((a) => a.name === LINUX)! });
  assert.throws(() => parseRelease(raw), {
    message: "Release v0.9.25 lists PoEssential-x86_64.AppImage 2 times; it must appear exactly once.",
  });
});

test("missing digest fails, whether absent, null or empty", () => {
  const message = "PoEssential-Setup.exe in release v0.9.25 has no digest, so the site cannot show its SHA-256.";
  for (const digest of [undefined, null, ""]) {
    const raw = withAsset(WIN, (a) => {
      if (digest === undefined) delete a.digest;
      else a.digest = digest;
      return a;
    });
    assert.throws(() => parseRelease(raw), { message });
  }
});

test("malformed digest fails: wrong prefix, wrong length, uppercase, not a string", () => {
  const hex = "b2e87276371a31e64061896bfd67821c221a4283af973e6604b2b790157dfa1d";
  for (const digest of [
    `sha512:${hex}`,
    hex,
    `SHA256:${hex}`,
    `sha256:${hex.slice(1)}`,
    `sha256:${hex}0`,
    `sha256:${hex.toUpperCase()}`,
    `sha256:${hex.slice(0, 63)}g`,
    ` sha256:${hex}`,
    `sha256:${hex}\n`,
    42,
  ]) {
    assert.throws(
      () => parseRelease(withAsset(LINUX, (a) => ({ ...a, digest }))),
      /^Error: PoEssential-x86_64\.AppImage in release v0\.9\.25 has digest .+, which is not "sha256:" followed by 64 lowercase hex digits\.$/,
      `digest ${JSON.stringify(digest)} should fail`,
    );
  }
});

test("draft fails", () => {
  assert.throws(() => parseRelease({ ...recorded("latest-v0.9.25.json"), draft: true }), {
    message: "Release v0.9.25 is a draft; the site only links to published releases.",
  });
});

test("prerelease fails", () => {
  assert.throws(() => parseRelease({ ...recorded("latest-v0.9.25.json"), prerelease: true }), {
    message: "Release v0.9.25 is a prerelease; the site only links to full releases.",
  });
});

test("missing draft or prerelease flags fail", () => {
  const raw = recorded("latest-v0.9.25.json");
  delete raw.prerelease;
  assert.throws(() => parseRelease(raw), {
    message: "Release v0.9.25 does not say whether it is a draft or a prerelease.",
  });
  assert.throws(() => parseRelease({ ...recorded("latest-v0.9.25.json"), draft: "false" }), /does not say/);
});

test("malformed tag fails", () => {
  for (const tag of ["0.9.25", "v0.9", "v0.9.25-beta", "v0.9.25 ", "v0.9.25/../x", "v٠.9.25", "", 925, undefined]) {
    assert.throws(
      () => parseRelease({ ...recorded("latest-v0.9.25.json"), tag_name: tag }),
      /^Error: The latest PoEssential release has tag .+, which is not of the form v1\.2\.3\.$/,
      `tag ${JSON.stringify(tag)} should fail`,
    );
  }
});

test("bad date fails", () => {
  for (const date of ["soon", "2026-02-31T10:00:00Z", "2026-12-21", "2026-12-21T19:02:48+02:00", "", null, 1797884544]) {
    assert.throws(
      () => parseRelease({ ...recorded("latest-v0.9.25.json"), published_at: date }),
      /^Error: Release v0\.9\.25 has published_at .+, which is not a valid UTC date and time\.$/,
      `date ${JSON.stringify(date)} should fail`,
    );
  }
});

test("bad size fails", () => {
  for (const size of [0, -1, 1.5, "135725227", null, Number.MAX_SAFE_INTEGER + 2]) {
    assert.throws(
      () => parseRelease(withAsset(WIN, (a) => ({ ...a, size }))),
      /^Error: PoEssential-Setup\.exe in release v0\.9\.25 has size .+, which is not a positive whole number of bytes\.$/,
      `size ${JSON.stringify(size)} should fail`,
    );
  }
});

test("a file that is not fully uploaded fails", () => {
  assert.throws(() => parseRelease(withAsset(WIN, (a) => ({ ...a, state: "starter" }))), {
    message: 'PoEssential-Setup.exe in release v0.9.25 is not fully uploaded (state "starter").',
  });
});

test("a response that is not a release object fails", () => {
  for (const raw of [null, [], "release", 1]) {
    assert.throws(() => parseRelease(raw), {
      message: "The latest PoEssential release data is not a JSON object.",
    });
  }
  assert.throws(() => parseRelease({ ...recorded("latest-v0.9.25.json"), assets: {} }), {
    message: "Release v0.9.25 has no list of files.",
  });
  const raw = recorded("latest-v0.9.25.json");
  (raw.assets as unknown[]).push("PoEssential-Setup.exe");
  assert.throws(() => parseRelease(raw), {
    message: "Release v0.9.25 lists a file entry that is not an object with a name.",
  });
});

test("long or strange values are quoted and cut short in messages", () => {
  const digest = `sha256:${"z".repeat(500)}`;
  assert.throws(
    () => parseRelease(withAsset(WIN, (a) => ({ ...a, digest }))),
    (error: Error) => error.message.length < 250 && error.message.includes('"sha256:zzz'),
  );
});
