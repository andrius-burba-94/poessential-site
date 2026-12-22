import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { addPolicy, checkPolicy, writePolicies } from "./page-policy.ts";

const START = '<!DOCTYPE html><html lang="en"><head><meta charSet="utf-8"/>';
/** A small page in the shape Next.js exports. */
const page = (body = "", head = "") =>
  `${START}<meta name="viewport" content="width=device-width"/>${head}<title>A · B</title></head><body>${body}</body></html>`;
const hash = (script: string) => `'sha256-${createHash("sha256").update(script).digest("base64")}'`;
const policy = (...hashes: string[]) =>
  `default-src 'none'; ${["script-src 'self'", ...hashes].join(" ")}; style-src 'self'; img-src 'self'; ` +
  "font-src 'self'; connect-src 'self'; base-uri 'self'; form-action 'none'";
const tag = (...hashes: string[]) =>
  `<meta http-equiv="Content-Security-Policy" content="${policy(...hashes)}"/>`;

/** A temporary site folder holding the given files. */
function site(files: Record<string, string | Uint8Array>) {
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
  using s = site({ "index.html": home, "features/index.html": page("<p>No scripts</p>"), "index.txt": "<style>" });
  const result = await writePolicies(s.dir);
  const wanted = tag(hash('a("é")'), hash("b()"));
  assert.equal(s.read("index.html"), START + wanted + home.slice(START.length));
  assert.ok(s.read("features/index.html").startsWith(START + tag() + "<meta name"));
  assert.equal(s.read("index.txt"), "<style>");
  assert.deepEqual(result, [
    { page: "features/index.html", scripts: 0, bytes: policy().length },
    { page: "index.html", scripts: 2, bytes: policy(hash('a("é")'), hash("b()")).length },
  ]);
});

test("matches a hash worked out by another tool", () => {
  // printf 'alert(1)' | openssl dgst -sha256 -binary | base64
  assert.ok(addPolicy(page("<script>alert(1)</script>")).includes("'sha256-bhHHL3z2vDgxUt0W3dWQOrprscmda2Y5pLsLg4GF+pI='"));
});

test("a second run changes nothing, and a stale policy is replaced", () => {
  const once = addPolicy(page("<script>a()</script>"));
  assert.equal(addPolicy(once), once);
  const changed = once.replace("a()", "b()");
  assert.equal(addPolicy(changed), addPolicy(page("<script>b()</script>")));
});

test("a script changed after the policy was written no longer matches", () => {
  const done = addPolicy(page("<script>a()</script>"));
  assert.equal(checkPolicy(done).scripts, 1);
  assert.throws(() => checkPolicy(done.replace("a()", "a( )")), /does not match its inline scripts/);
  assert.throws(() => checkPolicy(done.replace("</body>", "<script>c()</script></body>")), /does not match/);
  assert.throws(() => checkPolicy(page()), /has no Content-Security-Policy/);
});

test("tag-like text in scripts, attributes, comments and text raises no false alarm", () => {
  const scripts = [
    'x="<style>p{}</style><p style=\\"a\\" onclick=\\"b\\"><a href=\\"javascript:c\\">"',
    'y="</scripty> <script> <iframe> -->"',
    'z="<!-- only a comment opener"',
  ];
  const body =
    `<p title="<style> onclick='x' style='y'">1 < 2, &lt;style&gt; onload=x style="x"</p>` +
    "<!--$--><!-- --><!-- <style> <script>no()</script> --><p data-style=x data-on='>'>ok</p>" +
    '<svg><title>Icon</title><path d="M0"/></svg><a href="/javascript:notes">x</a>' +
    scripts.map((script) => `<script>${script}</script>`).join("");
  assert.ok(addPolicy(page(body)).startsWith(START + tag(...scripts.map(hash)) + "<meta name"));
});

test("finds scripts however their tags are written", () => {
  const html = addPolicy(page("<SCRIPT\nid='a>b'>one</SCRIPT ><script data-src=x>two</script\n><script/>three</script>"));
  assert.ok(html.startsWith(START + tag(hash("one"), hash("two"), hash("three")) + "<meta name"));
});

const refused: [string, string, RegExp][] = [
  ["no charset at the start", page().replace('<meta charSet="utf-8"/>', ""), /does not start with/],
  ["a charset further down", page().replace(START, `${START.slice(0, -23)}<title>x</title><meta charSet="utf-8"/>`), /does not start with/],
  ["an inline style block", page("", "<style>p{}</style>"), /inline <style> block/],
  ["a style block in an SVG", page("<svg><STYLE>p{}</STYLE></svg>"), /inline <style> block/],
  ["a style attribute", page('<p class="a"style="b">x</p>'), /style= attribute on a <p> tag/],
  ["a style attribute on its <html> tag", page().replace('lang="en"', 'lang="en" style="a"'), /style= attribute on a <html> tag/],
  ["an event handler", page("<img src=/a.png\nonError=x()>"), /onerror= attribute on a <img> tag/],
  ["a javascript: link", page('<a href="javascript:a()">x</a>'), /javascript: link on a <a> tag/],
  ["a disguised javascript: link", page('<a href=" Java&#x73;cr&Tab;ipt&colon;a()">x</a>'), /javascript: link/],
  ["a frame", page('<iframe src="/"></iframe>'), /<iframe> tag/],
  ["a second policy", page("", tag()), /another Content-Security-Policy/],
  ["a noscript block", page("<noscript><p>x</p></noscript>"), /<noscript> tag, whose contents/],
  ["a script without an end", page("<script>a()"), /<script> without an end that cannot be read/],
  ["a script whose end is unclear", page('<script>"<!--<script>"</script>'), /a script that cannot be read/],
  ["a script in an SVG", page("<svg><script>a()</script></svg>"), /a script that cannot be read/],
  ["a comment browsers end early", page("<!--><script>a()</script>-->"), /a comment that cannot be read/],
  ["a comment without an end", page("<!-- x"), /a comment that cannot be read/],
  ["a CDATA section", page("<svg><![CDATA[<script>]]></svg>"), /markup that cannot be read/],
  ["an unclosed quote", page('<p title="x>y</p>'), /a <p> tag that cannot be read/],
  ["the same attribute twice", page('<script src="/a.js" SRC="/b.js"></script>'), /a <script> tag that cannot be read/],
  ["markup inside a title", page("", "<title><b>x</b></title>"), /a <title> that cannot be read/],
  ["a carriage return", page("<script>a()\r\n</script>"), /carriage return or null character/],
];

for (const [what, html, message] of refused) {
  test(`refuses a page with ${what}, naming it and writing nothing`, async () => {
    using s = site({ "a.html": page("<script>a()</script>"), "z/index.html": html });
    await assert.rejects(writePolicies(s.dir), (error: Error) => {
      assert.match(error.message, message);
      assert.match(error.message, /^z\/index\.html .*\.$/);
      return true;
    });
    assert.equal(s.read("a.html"), page("<script>a()</script>"));
    assert.equal(s.read("z/index.html"), html);
  });
}

test("refuses a page that is not valid UTF-8, a folder without pages, and a missing folder", async () => {
  using bad = site({ "index.html": Buffer.concat([Buffer.from(page()), Buffer.from([0xff])]) });
  await assert.rejects(writePolicies(bad.dir), /^Error: index\.html is not valid UTF-8\.$/);
  using empty = site({ "index.txt": "x" });
  await assert.rejects(writePolicies(empty.dir), /There are no pages in .*; build the site first\./);
  await assert.rejects(writePolicies(join(empty.dir, "none")), /cannot be read; build the site first\./);
});
