// Decides whether the site should be deployed again because the app has a new version
// (.github/workflows/update.yml). Pure: no network access here; scripts/site-update.ts does that.

/** The parts of a deploy run in GitHub's API that the decision needs. */
export interface DeployRun {
  status: string;
  created_at: string;
}

export interface LatestRelease {
  tag_name: string;
  published_at: string;
}

/** How often a version is tried before it is left to the owner, who has then had an email for each. */
const TRIES = 3;

const parts = (tag: string) => tag.replace(/^v/, "").split(".").map(Number);
const isNewer = (a: string, b: string) => {
  const [x, y] = [parts(a), parts(b)];
  const at = x.findIndex((n, i) => n !== y[i]);
  return at >= 0 && x[at] > y[at];
};

/**
 * The version to put on the site, or why there is nothing to do. With `again` it also names the
 * version that is already there, to try the whole chain out, and doesn't count earlier tries.
 */
export function nextUpdate(live: string, latest: LatestRelease, runs: DeployRun[], again = false): { version: string } | { wait: string } {
  const version = latest.tag_name;
  if (version === live && !again) return { wait: `The site has the latest version, ${live}.` };
  if (isNewer(live, version)) return { wait: `The latest release, ${version}, is older than the site's ${live}.` };
  // Only one deploy can wait behind a running one, so another could push out one started by hand.
  if (runs.some((run) => run.status !== "completed")) return { wait: "A deploy is running or waiting." };
  // Every deploy since the release should have put it on the site, so each one here went wrong.
  const tries = runs.filter((run) => run.created_at > latest.published_at).length;
  if (tries >= TRIES && !again) {
    return { wait: `${tries} deploys since ${version} was published didn't put it on the site. When the cause is fixed, start the update workflow with "again" ticked.` };
  }
  return { version };
}
