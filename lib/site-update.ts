// Decides whether the site should be deployed again because the app has a new version
// (.github/workflows/update.yml). Pure: no network access here; scripts/site-update.ts does that.

/** The parts of a deploy run in GitHub's API that the decision needs. */
export interface DeployRun {
  /** "deploy <commit>", from run-name in deploy.yml. */
  display_title: string;
  head_sha: string;
  status: string;
  conclusion: string | null;
  created_at: string;
}

export interface LatestRelease {
  tag_name: string;
  published_at: string;
}

/** How often a new version is tried before it is left to the owner. */
const TRIES = 3;

const parts = (tag: string) => tag.replace(/^v/, "").split(".").map(Number);
const isNewer = (a: string, b: string) => {
  const [x, y] = [parts(a), parts(b)];
  const at = x.findIndex((n, i) => n !== y[i]);
  return at >= 0 && x[at] > y[at];
};

/**
 * The commit to deploy, or why not to. It is always the commit that is live now, so changes to the
 * site that are merged but not yet deployed keep waiting for the owner. With `again` it also deploys
 * when there is no new version, to try the whole chain out.
 */
export function nextUpdate(live: string, latest: LatestRelease, runs: DeployRun[], again = false): { commit: string } | { wait: string } {
  if (latest.tag_name === live && !again) return { wait: `The site has the latest version, ${live}.` };
  if (isNewer(live, latest.tag_name)) return { wait: `The latest release, ${latest.tag_name}, is older than the site's ${live}.` };
  // Only one deploy can wait behind a running one, so another could push out one started by hand.
  if (runs.some((run) => run.status !== "completed")) return { wait: "A deploy is running or waiting." };
  const failed = runs.filter((run) => run.conclusion !== "success" && run.created_at > latest.published_at);
  if (failed.length >= TRIES) return { wait: `${failed.length} deploys have failed since ${latest.tag_name} was published. Run the deploy workflow by hand.` };
  const last = runs.filter((run) => run.conclusion === "success").sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  if (!last) return { wait: "No successful deploy was found." };
  return { commit: /\b[0-9a-f]{40}$/.exec(last.display_title)?.[0] ?? last.head_sha };
}
