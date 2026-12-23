// Prints which commit to deploy because the app has a new version, for .github/workflows/update.yml:
//
//   node scripts/site-update.ts        "commit=<sha>", or "commit=" and the reason when there is nothing to do
//
// AGAIN=true deploys even without a new version, to try the whole chain out. It compares the version on the live site with the app's latest release (lib/site-update.ts). No
// npm packages. GITHUB_TOKEN is read from the environment and never printed.

import { appendFileSync } from "node:fs";
import { logLine, shownTag } from "../lib/site-watch.ts";
import { nextUpdate, type DeployRun, type LatestRelease } from "../lib/site-update.ts";

const token = process.env.GITHUB_TOKEN;

async function read(url: string, headers: Record<string, string> = {}): Promise<string> {
  const response = await fetch(url, { headers: { "User-Agent": "poessential-site-update", ...headers }, redirect: "error", signal: AbortSignal.timeout(20_000) });
  if (response.status !== 200) throw new Error(`${url} answered ${response.status}.`);
  return response.text();
}
const github = async (path: string) =>
  JSON.parse(await read(`https://api.github.com/repos/andrius-burba-94/${path}`, {
    Accept: "application/vnd.github+json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }));

try {
  const live = shownTag({ "/download/": await read("https://poessential.com/download/") });
  const latest = (await github("PoEssential/releases/latest")) as LatestRelease;
  const { workflow_runs: runs } = (await github("poessential-site/actions/workflows/deploy.yml/runs?per_page=50")) as { workflow_runs: DeployRun[] };
  const next = nextUpdate(live, latest, runs, process.env.AGAIN === "true");
  const commit = "commit" in next ? next.commit : "";
  console.log(logLine("wait" in next ? next.wait : `The site shows ${live} and the app is at ${latest.tag_name}: deploying ${commit} again.`));
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `commit=${commit}\n`);
} catch (error) {
  console.error(`::error::${logLine((error as Error).message)}`);
  process.exitCode = 1;
}
