import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { formatDate, parseRelease, shortSha, type RawRelease } from "./release.ts";

const fixture: RawRelease = JSON.parse(
  readFileSync(new URL("../data/release.fixture.json", import.meta.url), "utf8"),
);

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

test("parseRelease reads the fixture", () => {
  const release = parseRelease(fixture);
  assert.equal(release.version, fixture.tag_name.replace(/^v/, ""));
  assert.equal(release.tag, fixture.tag_name);
  assert.match(release.date, /^\d{1,2} [A-Z][a-z]+ \d{4}$/);
  assert.equal(
    release.windows.url,
    `https://github.com/andrius-burba-94/PoEssential/releases/download/${fixture.tag_name}/PoEssential-Setup.exe`,
  );
  assert.equal(
    release.linux.url,
    `https://github.com/andrius-burba-94/PoEssential/releases/download/${fixture.tag_name}/PoEssential-x86_64.AppImage`,
  );
  assert.match(release.windows.sha256, /^[0-9a-f]{64}$/);
  assert.equal(`sha256:${release.windows.sha256}`, fixture.assets.find((a) => a.name === "PoEssential-Setup.exe")?.digest);
});

test("parseRelease strips only a leading v from the tag", () => {
  assert.equal(parseRelease({ ...fixture, tag_name: "v1.2.3" }).version, "1.2.3");
  assert.equal(parseRelease({ ...fixture, tag_name: "1.2.3" }).version, "1.2.3");
});

test("parseRelease refuses a release without the Windows file", () => {
  const raw = { ...fixture, assets: fixture.assets.filter((a) => a.name !== "PoEssential-Setup.exe") };
  assert.throws(() => parseRelease(raw), /no PoEssential-Setup\.exe/);
});

test("parseRelease refuses a malformed digest", () => {
  const raw = {
    ...fixture,
    assets: fixture.assets.map((a) => ({ ...a, digest: "sha256:xyz" })),
  };
  assert.throws(() => parseRelease(raw), /valid sha256/);
});
