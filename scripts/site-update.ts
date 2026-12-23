// Says which version of the app to put on the site, for .github/workflows/update.yml:
//
//   node scripts/site-update.ts        writes "version=v1.2.3", or "version=" when there is nothing to do
//
// It compares the version on the live site with the app's latest release (lib/site-update.ts).
// AGAIN=true names the version also when it is on the site already, to try the whole chain out. No
// npm packages. GITHUB_TOKEN is read from the environment and never printed.

import { appendFileSync } from "node:fs";
import { logLine, shownTag } from "../lib/site-watch.ts";
import { nextUpdate, type DeployRun, type LatestRelease } from "../lib/site-update.ts";
import { tryThreeTimes } from "./try-three-times.ts";

const token = process.env.GITHUB_TOKEN;

const read = (url: string, headers: Record<string, string> = {}) =>
  tryThreeTimes(url, async () => {
    const response = await fetch(url, {
      headers: { "User-Agent": "poessential-site-update", ...headers },
      redirect: "error",
      signal: AbortSignal.timeout(20_000),
    });
    if (response.status !== 200) throw new Error(`answered ${response.status}`);
    return response.text();
  });
const github = async (path: string) =>
  JSON.parse(await read(`https://api.github.com/repos/andrius-burba-94/${path}`, {
    Accept: "application/vnd.github+json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }));

try {
  const live = shownTag({ "/download/": await read("https://poessential.com/download/") });
  const latest = (await github("PoEssential/releases/latest")) as LatestRelease;
  if (!/^v\d+\.\d+\.\d+$/.test(latest.tag_name)) throw new Error(`The latest release is called "${latest.tag_name}", not like v1.2.3.`);
  const { workflow_runs: runs } = (await github("poessential-site/actions/workflows/deploy.yml/runs?per_page=50")) as { workflow_runs: DeployRun[] };
  const next = nextUpdate(live, latest, runs, process.env.AGAIN === "true");
  const version = "version" in next ? next.version : "";
  console.log(logLine("wait" in next ? next.wait : `The site shows ${live}: putting ${version} on it.`));
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `version=${version}\n`);
} catch (error) {
  console.error(`::error::${logLine((error as Error).message)}`);
  process.exitCode = 1;
}
