// The security policy (docs/PLAN.md, step 7): each built page allows exactly its own inline
// scripts, nothing on the site breaks a policy in use, a script that is not listed is stopped and
// reported, and the server sends the fixed headers. Shares no code with lib/page-policy.ts, which
// writes the policies: here the browser's own parser reads the pages.
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Locator, Page } from "@playwright/test";
import { DESKTOP, PAGES, expect, loadPictures, settle, test } from "./support";

const OUT = fileURLToPath(new URL("../out/", import.meta.url));

/** Every page file in out/, with the address it is served at: features/index.html is /features/. */
function builtPages() {
  const files = readdirSync(OUT, { recursive: true, encoding: "utf8" })
    .map((file) => file.replaceAll("\\", "/"))
    .filter((file) => file.endsWith(".html"));
  return files.map((file) => ({ file, address: `/${file.replace(/(^|\/)index\.html$/, "$1")}` }));
}

/**
 * Collects everything the browser reports about a policy from now on: the event, and the console
 * message, which each browser words differently. Call before the page is opened.
 */
async function watchPolicy(page: Page) {
  const reports: { from: "event" | "console"; text: string }[] = [];
  const EVENT = "[policy event]";
  page.on("console", (message) => {
    const text = message.text();
    if (text.startsWith(EVENT)) reports.push({ from: "event", text });
    else if (/content.security.policy/i.test(text)) reports.push({ from: "console", text });
  });
  // Runs before any script of the page.
  await page.addInitScript((prefix) => {
    window.addEventListener("securitypolicyviolation", (e) =>
      console.info(`${prefix} ${e.effectiveDirective} blocked ${e.blockedURI} on ${e.documentURI}`),
    );
  }, EVENT);
  return reports;
}

/** Waits until React runs this element, which only happens when the page's own scripts ran. */
const expectScriptsRan = (element: Locator) =>
  expect
    .poll(() => element.evaluate((el) => Object.keys(el).some((k) => k.startsWith("__reactProps"))), {
      message: "the page's own scripts ran",
    })
    .toBe(true);

test("every built page allows exactly its own inline scripts, in a policy placed before them", async ({
  pageAt,
  request,
}) => {
  const page = await pageAt(DESKTOP);
  const pages = builtPages();
  expect(pages.length, "built pages found in out/").toBeGreaterThan(0);

  for (const { file, address } of pages) {
    const delivered = await (await request.get(address)).text();
    expect(delivered, `${address} serves ${file}`).toBe(readFileSync(join(OUT, file), "utf8"));
    // DOMParser reads the page as delivered and runs none of its scripts.
    const { scripts, charset, policy, policies } = await page.evaluate((html) => {
      const doc = new DOMParser().parseFromString(html, "text/html");
      const isPolicy = (el?: Element) =>
        el?.getAttribute("http-equiv")?.toLowerCase() === "content-security-policy";
      const [first, second] = doc.head.children;
      return {
        scripts: [...doc.querySelectorAll("script:not([src])")].map((s) => s.textContent ?? ""),
        charset: first?.getAttribute("charset"),
        policy: isPolicy(second) ? second.getAttribute("content") : null,
        policies: [...doc.querySelectorAll("meta")].filter(isPolicy).length,
      };
    }, delivered);

    // First and second in <head>, so before every script.
    expect.soft(charset, `${file}: the first element in <head> is the charset`).toMatch(/^utf-8$/i);
    expect.soft(policies, `${file}: policy tags`).toBe(1);
    expect.soft(policy, `${file}: the policy comes directly after the charset`).toBeTruthy();

    const directives = new Map(
      (policy ?? "").split(";").map((d) => {
        const [name, ...sources] = d.trim().split(/\s+/);
        return [name, sources] as const;
      }),
    );
    expect.soft(directives.get("default-src"), `${file}: default-src`).toEqual(["'none'"]);
    // Leaves no room for 'unsafe-inline', 'unsafe-eval', a wildcard, a scheme or another host.
    const loose = [...directives.values()]
      .flat()
      .filter((s) => !/^'(none|self|sha256-[A-Za-z0-9+/]{43}=)'$/.test(s));
    expect.soft(loose, `${file}: sources other than 'none', 'self' and hashes`).toEqual([]);

    expect.soft(scripts.length, `${file}: inline scripts found`).toBeGreaterThan(0);
    const hashes = scripts.map((s) => `'sha256-${createHash("sha256").update(s).digest("base64")}'`);
    const listed = (directives.get("script-src") ?? []).filter((s) => s !== "'self'");
    expect
      .soft(listed.sort(), `${file}: hashes in the policy are those of its inline scripts`)
      .toEqual([...new Set(hashes)].sort());
  }
});

for (const { name, path, status } of PAGES) {
  test(`${name} breaks no policy while it is scrolled, left by a link and returned to`, async ({
    pageAt,
  }) => {
    const page = await pageAt(DESKTOP);
    const reports = await watchPolicy(page);
    await page.goto(path);
    await settle(page);
    await page.evaluate(loadPictures);

    const target = path === "/features/" ? "Download" : "Features";
    const link = page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: target });
    await expectScriptsRan(link);
    const heading = await page.locator("h1").innerText();
    // A mark that is lost if the browser loads a new document instead of the router moving.
    await page.evaluate(() => void document.documentElement.setAttribute("data-e2e-same", ""));

    await link.click();
    await expect(page).toHaveURL(new RegExp(`/${target.toLowerCase()}/$`));
    await expect(page.locator("h1")).not.toHaveText(heading);
    await page.evaluate(loadPictures);
    await page.goBack();
    await expect(page.locator("h1")).toHaveText(heading);
    // From the not-found page the router itself falls back to loading a new document.
    if (status === 200) {
      await expect(page.locator("html"), "the router moved between pages").toHaveAttribute(
        "data-e2e-same",
      );
    }
    await page.evaluate(loadPictures);

    expect(reports).toEqual([]);
  });
}

test("the Download page breaks no policy while its fold-out and Copy buttons are used", async ({
  pageAt,
  browserName,
}) => {
  const page = await pageAt(DESKTOP);
  if (browserName === "chromium") {
    await page.context().grantPermissions(["clipboard-write"]);
  }
  const reports = await watchPolicy(page);
  await page.goto("/download/");
  await settle(page);

  const foldOut = page.locator("details");
  await foldOut.locator("summary").click();
  for (const [i, label] of ["Windows checksum", "Linux checksum"].entries()) {
    // Hidden until the page's own scripts run; says "copied" only once the browser has done it
    // (keyboard.spec.ts reads the clipboard back).
    await foldOut.getByRole("button", { name: `Copy ${label}` }).click();
    await expect(foldOut.getByRole("status").nth(i)).toHaveText(`${label} copied`);
  }
  await foldOut.locator("summary").click();
  await expect(foldOut).not.toHaveAttribute("open");

  expect(reports).toEqual([]);
});

const ALARM = 'document.documentElement.setAttribute("data-e2e-alarm", "");';
for (const [change, alter] of [
  ["an added inline script", (html: string) => html.replace("</head>", `<script>${ALARM}</script></head>`)],
  ["a changed inline script", (html: string) => html.replace("<script>", `<script>${ALARM}`)],
] as const) {
  test(`${change} does not run and is reported, and would run without the policy`, async ({
    pageAt,
    browserName,
  }) => {
    const page = await pageAt(DESKTOP);
    const reports = await watchPolicy(page);
    let withPolicy = true;
    await page.route("/", async (route) => {
      const response = await route.fetch();
      const html = await response.text();
      const altered = alter(html);
      expect(altered, "the page was altered").not.toBe(html);
      const policy = /<meta http-equiv="Content-Security-Policy"[^>]*>/;
      await route.fulfill({ response, body: withPolicy ? altered : altered.replace(policy, "") });
    });

    await page.goto("/");
    await settle(page);
    await expect.poll(() => reports.filter((r) => r.from === "event").length).toBe(1);
    expect(reports.find((r) => r.from === "event")!.text).toMatch(/script-src\S* blocked inline/);
    // Not checked in Firefox, whose own message may not reach the test; the event does.
    if (browserName !== "firefox") {
      await expect.poll(() => reports.filter((r) => r.from === "console").length).toBeGreaterThan(0);
    }
    await expect(page.locator("html"), "the script did not run").not.toHaveAttribute("data-e2e-alarm");

    withPolicy = false;
    await page.goto("/");
    await expect(page.locator("html"), "without the policy it runs").toHaveAttribute("data-e2e-alarm");
  });
}

for (const [what, path, status] of [
  ["a page", "/download/", 200],
  ["a static file", "/fonts/archivo-variable-latin.woff2", 200],
  ["a missing page", "/no-such-page/", 404],
] as const) {
  test(`${what} is sent with the fixed security headers`, async ({ request }) => {
    const response = await request.get(path);
    expect(response.status()).toBe(status);
    const headers = response.headers();
    expect.soft(headers["x-content-type-options"]).toBe("nosniff");
    expect.soft(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect
      .soft(headers["content-security-policy"])
      .toBe("frame-ancestors 'none'; base-uri 'self'; form-action 'none'");
    expect.soft(headers["permissions-policy"]).toMatch(/\bcamera=\(\).*\bgeolocation=\(\)/);
    expect.soft(headers["permissions-policy"], "the Copy buttons need it").not.toContain("clipboard");
  });
}

test("a page on another origin cannot show the site in a frame", async ({ pageAt, baseURL }) => {
  const page = await pageAt(DESKTOP);
  // localhost is another origin than 127.0.0.1. The test answers for it; nothing is served there.
  const other = "http://localhost:4173/other-site";
  await page.route(other, (route) =>
    route.fulfill({ contentType: "text/html", body: `<iframe src="${baseURL}/"></iframe>` }),
  );
  // A page that is shown asks for its scripts; one that is refused never gets that far.
  const asked: string[] = [];
  page.on("request", (r) => asked.push(new URL(r.url()).pathname));
  const scripts = () => asked.filter((path) => path.startsWith("/_next/static/"));

  await page.goto(other); // waits for the frame too
  expect(asked, "the frame asked for the site").toContain("/");
  expect(scripts(), "files the framed site loaded").toEqual([]);

  // The same frame does show the site when the header is taken off, so the check above can fail.
  await page.route(`${baseURL}/`, async (route) => {
    const response = await route.fetch();
    const headers = response.headers();
    delete headers["content-security-policy"];
    await route.fulfill({ response, headers });
  });
  await page.goto(other);
  await expect.poll(() => scripts().length).toBeGreaterThan(0);
});
