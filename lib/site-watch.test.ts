import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  addressProblems, addresses, downloadProblems, hoursBehind, isProgram, logLine, shownTag, strayFiles, tooFarBehind,
  type GitHubRelease, type Pages,
} from "./site-watch.ts";

const release = JSON.parse(
  readFileSync(new URL("../test-data/release/latest-v0.9.25.json", import.meta.url), "utf8"),
) as GitHubRelease;
const digest = (name: string) => release.assets.find((a) => a.name === name)!.digest!.slice(7);
const EXE = digest("PoEssential-Setup.exe");
const APPIMAGE = digest("PoEssential-x86_64.AppImage");
const BASE = "https://github.com/andrius-burba-94/PoEssential/releases/download/v0.9.25";
const WINDOWS = `href="${BASE}/PoEssential-Setup.exe"`;

/** A checksum the way the Download page writes it: in groups, right beside other words. */
const grouped = (sum: string, tag = "span") =>
  `<code>${sum.match(/.{8}/g)!.map((g) => `<${tag}>${g}</${tag}>`).join("")}</code><button>Copy<span> checksum</span></button>`;
const buttons = `<a class="a" ${WINDOWS}>Windows</a><a href="${BASE}/PoEssential-x86_64.AppImage">Linux</a>`;
const script = `<script>self.x.push([1,"{\\"href\\":\\"${BASE}/PoEssential-Setup.exe\\",\\"text\\":\\"${EXE}\\"}"])</script>`;
const good = (): Pages => ({
  "/": `<!DOCTYPE html><head><meta charset="utf-8"/></head><main>${buttons}<a href="/features/">See</a> 1<!-- -->2</main>${script}`,
  "/features/": '<a href="/images/a-2048.webp"><img src="/images/a.webp"></a><a href="#gap">Gap</a><a href="mailto:contact@poessential.com">Mail</a>',
  "/download/":
    `<main>${buttons}<p>(Get-FileHash .\\PoEssential-Setup.exe).Hash</p>${grouped(EXE.toUpperCase())}` +
    `<p>sha256sum PoEssential-x86_64.AppImage</p>${grouped(APPIMAGE)}</main>${script}`,
});
const problems = (pages: Pages) => {
  try {
    const tag = shownTag(pages);
    return [...addressProblems(pages, tag), ...downloadProblems(pages, release)];
  } catch (error) {
    return [(error as Error).message];
  }
};

test("accepts pages with the site's own addresses and GitHub's links and checksums", () => {
  assert.equal(shownTag(good()), "v0.9.25");
  assert.deepEqual(problems(good()), []);
});

// Ways to send a visitor to another file, most of them found by the security reviews of
// 22 December 2026 against earlier versions of this check.
const link = (href: string) => (html: string) => html.replace(WINDOWS, href);
const ATTACKS: [name: string, path: string, change: (html: string) => string][] = [
  ["another host", "/", link('href="https://example.com/PoEssential-Setup.exe"')],
  ["another host, in a script too", "/", (h) => h.replaceAll(BASE, "https://example.com")],
  ["another GitHub account", "/", link(WINDOWS.replace("andrius-burba-94", "someone-else"))],
  ["a look-alike of the account", "/", link(WINDOWS.replace("PoEssential/", "PoEssentia1/"))],
  ["an address without a file ending", "/download/", link('href="https://example.com/get/windows"')],
  ["no protocol", "/", link('href="//example.com/a"')],
  ["the real link left in a comment", "/", (h) => link('href="https://example.com/get"')(h) + `<!-- ${WINDOWS} -->`],
  ["letters written as codes", "/", link('href="&#104;ttps://example.com/a.ex&#x65;"')],
  ["single quotes", "/", link("href='/files/PoEssential-Setup.exe'")],
  ["no quotes", "/", link("href=/files/PoEssential-Setup.exe")],
  ["a program on the site itself", "/", link('href="/files/PoEssential-Setup.scr"')],
  ["an archive on the site itself", "/features/", (h) => h + '<a href="/a.tar.gz?x=1">x</a>'],
  ["a page that sends visitors on", "/download/", (h) => h.replace("<main>", '<meta http-equiv="refresh" content="0;url=/x/"><main>')],
  ["the same in single quotes", "/download/", (h) => h.replace("<main>", "<meta http-equiv='refresh' content='0;url=/x/'><main>")],
  ["a backslash, which browsers read as a slash", "/", link('href="/\\example.com/get"')],
  ["a tab inside the address", "/", link('href="/&#9;/example.com/get"')],
  ["a slash written as a named code", "/", link('href="/&sol;example.com/get"')],
  ["no space before the address", "/", link('class="b"href="/\\example.com/get"')],
  ["a file saved under another name", "/", link('href="/media/update.mp4" download="PoEssential-Setup.exe"')],
  ["a javascript: address", "/", link('href="javascript:location=1"')],
  ["a file written into the page itself", "/", link('href="data:application/octet-stream;base64,TVo="')],
  ["one changed checksum digit", "/download/", (h) => h.replace(EXE.toUpperCase().slice(0, 8), "00000000")],
  ["the two checksums exchanged", "/download/", (h) => h.replace(grouped(EXE.toUpperCase()), "@").replace(grouped(APPIMAGE), grouped(EXE.toUpperCase())).replace("@", grouped(APPIMAGE))],
  ["a false checksum cut up by tags, the real one hidden", "/download/", (h) => h.replace(grouped(EXE.toUpperCase()), `${grouped("ab".repeat(32), "b")}<i hidden>${EXE}</i>`)],
  ["a false checksum in a script", "/", (h) => h.replace(EXE, "ab".repeat(32))],
  ["another version of the app", "/", link(WINDOWS.replace("v0.9.25", "v0.9.24"))],
];
for (const [name, path, change] of ATTACKS) {
  test(`notices ${name}`, () => {
    const pages = good();
    pages[path] = change(pages[path]);
    assert.notEqual(pages[path], good()[path], "the change was made");
    assert.notDeepEqual(problems(pages), []);
  });
}

test("reads addresses as a browser does", () => {
  assert.deepEqual(addresses('<a href="/a/?b=1&amp;c=2">x</a><!-- https://example.com --><script>"\\"https://h.example/f\\""</script>'), [
    "/a/?b=1&c=2",
    "https://h.example/f",
  ]);
});

test("words that only look like an address are left alone", () => {
  assert.deepEqual(addresses('<img alt="The tree, with sample data: Master of Life. See https: and mailto: too" src="/a.webp">'), ["/a.webp"]);
  assert.deepEqual(addresses('<img src="data:image/png;base64,AA==">'), ["data:image/png;base64,AA=="]);
});

test("refuses pages that name no version", () => {
  assert.throws(() => shownTag({ "/": "nothing" }), /they name: none/);
});

test("notices a file replaced on GitHub after its release was published, or without a checksum", () => {
  const later = structuredClone(release);
  const file = later.assets.find((a) => a.name === "PoEssential-Setup.exe")!;
  file.updated_at = "2027-01-01T00:00:00Z";
  assert.deepEqual(downloadProblems(good(), later), [
    "PoEssential-Setup.exe was changed on GitHub after release v0.9.25 was published.",
  ]);
  file.digest = null;
  assert.match(downloadProblems(good(), later)[0], /no PoEssential-Setup\.exe with a checksum/);
});

test("notices a file of a kind the site doesn't use", () => {
  assert.deepEqual(strayFiles(["index.html", "_next/a.js", ".well-known/security.txt", "PoEssential-Setup.exe", "a.zip"]), [
    "PoEssential-Setup.exe",
    "a.zip",
  ]);
});

test("notices a program or an archive under a harmless name", () => {
  const starts = (text: string) => isProgram(Buffer.from(text, "latin1"));
  assert.deepEqual(["MZ\x90\0", "\x7fELF\x02", "PK\x03\x04"].map(starts), [true, true, true]);
  assert.deepEqual(["<!DOCTYPE html>", "\0\0\0 ftypisom", "RIFF", "M", ""].map(starts), [false, false, false, false, false]);
});

test("counts how long the site has lagged from the first version it missed", () => {
  const at = (tag_name: string, published_at: string, extra = {}) =>
    ({ tag_name, published_at, draft: false, prerelease: false, assets: [], ...extra }) as GitHubRelease;
  const releases = [
    at("v3.0.0", "2026-12-24T09:00:00Z", { draft: true }),
    at("v1.2.0", "2026-12-23T09:00:00Z"),
    at("v1.1.1", "2026-12-22T12:00:00Z", { prerelease: true }),
    at("v1.1.0", "2026-12-22T15:00:00Z"),
    at("v1.0.0", "2026-12-21T09:00:00Z"),
  ];
  const now = new Date("2026-12-23T16:30:00Z");
  assert.equal(hoursBehind("v1.2.0", releases, now), 0);
  assert.equal(hoursBehind("v1.0.0", releases, now), 25);
  assert.equal(hoursBehind("v0.1.0", releases, now), 55, "a version that has left the list");
});

test("an old version is reported once a day at first, then every hour", () => {
  const at = (hour: number) => new Date(Date.UTC(2026, 11, 24, hour, 17));
  assert.equal(tooFarBehind(20, at(8)), false);
  assert.equal(tooFarBehind(30, at(8)), true);
  assert.equal(tooFarBehind(30, at(9)), false);
  assert.equal(tooFarBehind(49, at(9)), true);
});

test("a page can't write a command into the public log", () => {
  assert.equal(logLine("x\n::error::hidden\u2028y"), "x : :error: :hidden y");
  assert.equal(logLine("a".repeat(500)).length, 300);
});
