// Checks the site's addresses, downloads and checksums (lib/site-watch.ts). Two uses:
//
//   node scripts/watch-site.ts out                        the built site, in CI and before a deploy
//   node scripts/watch-site.ts https://poessential.com    the live site, every hour
//
// The built site is read twice: as files, and in Chrome after the pages' scripts have run (Chrome
// is part of GitHub's runners; elsewhere set CHROME_PATH). On the live site it also checks that the
// pages answer, that the certificate has two weeks left, that the app has had no newer version for
// more than a day, and, with --deployed <folder>, that every page, script and style is byte for
// byte the one deployed. Any problem ends it with exit code 1, and GitHub then emails whoever last
// changed the schedule in .github/workflows/watch.yml. GITHUB_TOKEN raises GitHub's limit; it is
// never printed.

import { execFile, spawn } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, sep } from "node:path";
import { connect } from "node:tls";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import {
  addressProblems, downloadProblems, hoursBehind, isProgram, logLine, shownTag, strayFiles, tooFarBehind,
  type GitHubRelease, type Pages,
} from "../lib/site-watch.ts";

const API = "https://api.github.com/repos/andrius-burba-94/PoEssential/releases";
const PAGES = ["/", "/features/", "/download/"];
const MIN_CERTIFICATE_DAYS = 14;

const [target = "out", ...flags] = process.argv.slice(2);
const live = target.startsWith("https://");
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** The bytes at an address, tried three times, so one dropped connection is not an alarm. */
async function read(url: string, headers: Record<string, string> = {}): Promise<Buffer> {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, {
        headers: { "User-Agent": "poessential-site-watch", ...headers },
        // A redirect is not the page.
        redirect: "error",
        signal: AbortSignal.timeout(20_000),
      });
      if (response.status !== 200) throw new Error(`answered ${response.status}`);
      return Buffer.from(await response.arrayBuffer());
    } catch (error) {
      if (attempt === 3) throw new Error(`${url}: ${(error as Error).message}`);
      await wait(attempt * 10_000);
    }
  }
}

const github = async (path: string) =>
  JSON.parse(
    (
      await read(`${API}${path}`, {
        Accept: "application/vnd.github+json",
        ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
      })
    ).toString(),
  );

const filesIn = (folder: string) =>
  readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name).slice(join(folder).length + 1).split(sep).join("/"));
/** The address a file is served at: "features/index.html" is "/features/". */
const addressOf = (file: string) => `/${file.replace(/(^|\/)index\.html$/, "$1")}`;

const builtPages = (folder: string): Pages =>
  Object.fromEntries(
    filesIn(folder).filter((f) => f.endsWith(".html")).map((f) => [addressOf(f), readFileSync(join(folder, f), "utf8")]),
  );

/** The built pages as Chrome has them once their scripts have run. */
async function pagesInChrome(folder: string): Promise<Pages> {
  const chrome = [process.env.CHROME_PATH, "/usr/bin/google-chrome", "C:/Program Files/Google/Chrome/Application/chrome.exe"]
    .find((path) => path && existsSync(path));
  if (!chrome) throw new Error("Chrome was not found, so the pages were not read in a browser. Set CHROME_PATH.");
  const server = spawn(process.execPath, [fileURLToPath(new URL("serve.mjs", import.meta.url)), folder, "4179"], { stdio: ["ignore", "pipe", "inherit"] });
  try {
    await new Promise((resolve, reject) => {
      server.stdout.once("data", resolve);
      server.once("exit", () => reject(new Error("The test server did not start.")));
    });
    const pages: Pages = {};
    for (const path of PAGES) {
      const { stdout } = await promisify(execFile)(
        chrome,
        ["--headless=new", "--disable-gpu", "--no-first-run", "--virtual-time-budget=3000", "--dump-dom", `http://127.0.0.1:4179${path}`],
        { maxBuffer: 1 << 24, timeout: 60_000 },
      );
      pages[path] = stdout;
    }
    return pages;
  } finally {
    server.kill();
  }
}

function certificateDaysLeft(host: string): Promise<number> {
  return new Promise((resolve, reject) => {
    const socket = connect({ host, port: 443, servername: host }, () => {
      const until = Date.parse(socket.getPeerCertificate().valid_to);
      socket.end();
      resolve(Math.floor((until - Date.now()) / 86_400_000));
    });
    socket.setTimeout(20_000, () => socket.destroy(new Error("no answer within 20 seconds")));
    socket.on("error", (error) => reject(new Error(`The certificate check failed: ${error.message}`)));
  });
}

/** The live pages, scripts and styles that differ from the deployed files. */
async function changedFiles(folder: string): Promise<string[]> {
  const files = filesIn(folder).filter((f) => /\.(?:html|js|css)$/.test(f));
  const changed: string[] = [];
  for (const file of files) {
    if (!(await read(target + addressOf(file))).equals(readFileSync(join(folder, file)))) {
      changed.push(`${addressOf(file)} is not the file that was deployed.`);
    }
  }
  console.log(`Compared ${files.length} live files with the last deploy.`);
  return changed;
}

const problems: string[] = [];
try {
  const views: Pages[] = live
    ? [Object.fromEntries(await Promise.all(PAGES.map(async (p) => [p, (await read(target + p)).toString()])))]
    : [builtPages(target), await pagesInChrome(target)];
  const tag = shownTag(views[0]);
  const release = (await github(`/tags/${tag}`)) as GitHubRelease;
  for (const pages of views) problems.push(...addressProblems(pages, tag), ...downloadProblems(pages, release));

  if (live) {
    const days = await certificateDaysLeft(new URL(target).hostname);
    if (!(days >= MIN_CERTIFICATE_DAYS)) problems.push(`The certificate runs out in ${days} days.`);

    const now = new Date();
    const behind = hoursBehind(tag, (await github("?per_page=100")) as GitHubRelease[], now);
    const text = `The site shows ${tag}, but a newer version has been out for ${behind} hours. Run the deploy workflow.`;
    if (tooFarBehind(behind, now)) problems.push(text);
    else if (behind > 0) console.log(`::notice::${logLine(text)}`);

    const deployed = flags[flags.indexOf("--deployed") + 1];
    if (flags.includes("--deployed") && existsSync(deployed)) problems.push(...(await changedFiles(deployed)));
  } else {
    const files = filesIn(target);
    problems.push(
      ...strayFiles(files).map((f) => `/${f} is not a kind of file the site uses.`),
      ...files.filter((f) => isProgram(readFileSync(join(target, f)))).map((f) => `/${f} is a program or an archive.`),
    );
  }
  if (problems.length === 0) console.log(`OK: ${target} offers ${tag}, with GitHub's own links and checksums.`);
} catch (error) {
  problems.push((error as Error).message);
}
for (const problem of new Set(problems)) console.error(`::error::${logLine(problem)}`);
if (problems.length > 0) process.exitCode = 1;
