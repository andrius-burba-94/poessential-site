import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { addPolicy, writePolicies } from "./page-policy.ts";

const START = '<!DOCTYPE html><html lang="en"><head><meta charSet="utf-8"/>';
/** A small page in the shape Next.js exports. */
const page = (body = "") => `${START}<title>A · B</title></head><body>${body}</body></html>`;
const hash = (script: string) => `'sha256-${createHash("sha256").update(script).digest("base64")}'`;
const tag = (...hashes: string[]) =>
  `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; ` +
  `${["script-src 'self'", ...hashes].join(" ")}; style-src 'self'; img-src 'self'; ` +
  `font-src 'self'; media-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'"/>`;

/** A temporary site folder holding the given files. */
function site(files: Record<string, string>) {
  const dir = mkdtempSync(join(tmpdir(), "page-policy-"));
  for (const [name, content] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    writeFileSync(join(dir, name), content);
  }
  return {
    dir,
    read: (name: string) => readFileSync(join(dir, name), "utf8"),
    [Symbol.dispose]: () => rmSync(dir, { recursive: true, force: true }),
  };
}

test("writes each page its own policy, right after the charset, and leaves the rest alone", async () => {
  const home = page('<script>a("é")</script><script src="/x.js" async=""></script><script id="_R_">b()</script>');
  using s = site({ "index.html": home, "features/index.html": page(), "index.txt": "<style>" });
  assert.equal((await writePolicies(s.dir)).length, 2);
  assert.equal(s.read("index.html"), START + tag(hash('a("é")'), hash("b()")) + home.slice(START.length));
  assert.equal(s.read("features/index.html"), START + tag() + page().slice(START.length));
  assert.equal(s.read("index.txt"), "<style>");
});

test("matches a hash worked out by another tool", () => {
  // printf 'alert(1)' | openssl dgst -sha256 -binary | base64
  assert.ok(addPolicy(page("<script>alert(1)</script>")).includes("'sha256-bhHHL3z2vDgxUt0W3dWQOrprscmda2Y5pLsLg4GF+pI='"));
});

test("a second run changes nothing, and a stale policy is replaced", () => {
  const once = addPolicy(page("<script>a()</script>"));
  assert.equal(addPolicy(once), once);
  assert.equal(addPolicy(once.replace("a()", "b()")), addPolicy(page("<script>b()</script>")));
});

test("tag-like text in scripts, and escaped text, raise no false alarm", () => {
  const script = 'x="<style><p style=\\"a\\" onclick=\\"b\\"><iframe>"';
  const html = page(`<p title="&lt;style&gt; style=&quot;x&quot;">1 &lt; 2 onload=x</p><script>${script}</script>`);
  assert.ok(addPolicy(html).startsWith(START + tag(hash(script)) + "<title>"));
});

for (const [what, html, message] of [
  ["no charset at the start", page().replace('<meta charSet="utf-8"/>', ""), /does not start with .*, but with: <!DOCTYPE html><html lang="en"><head><title>/],
  ["an inline style block", page("<style>p{}</style>"), /an inline <style> block, .*: <style>p/],
  ["a style attribute", page('<img alt="" style="color:red"/>'), /a style attribute, .*: <img alt="" style=/],
  ["an event handler", page('<img onError="x()"/>'), /an inline event handler, .*: <img onError/],
  ["a javascript: link", page('<a href="javascript:a()">x</a>'), /a javascript: link, .*: <a href/],
  ["a frame", page('<iframe src="/"></iframe>'), /a frame or embedded object, .*: <iframe/],
  ["a script whose end is unclear", page('<script>"<!--<script>"</script>'), /a script that cannot be read safely/],
  ["a carriage return in a script", page("<script>a()\r\n</script>"), /a script that cannot be read safely/],
] as [string, string, RegExp][]) {
  test(`refuses a page with ${what}, shows where, and writes nothing`, async () => {
    using s = site({ "a.html": page("<script>a()</script>"), "z.html": html });
    await assert.rejects(writePolicies(s.dir), (error: Error) => {
      assert.match(error.message, message);
      assert.match(error.message, /^z\.html /);
      return true;
    });
    assert.equal(s.read("a.html"), page("<script>a()</script>"));
  });
}

test("refuses a folder without pages", async () => {
  using empty = site({ "index.txt": "x" });
  await assert.rejects(writePolicies(empty.dir), /There are no pages in .*; build the site first\./);
});
