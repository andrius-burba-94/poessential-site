import { test } from "node:test";
import assert from "node:assert/strict";
import { nextUpdate, type DeployRun } from "./site-update.ts";

const LIVE = "a".repeat(40);
const MERGED = "b".repeat(40);
const latest = { tag_name: "v0.10.0", published_at: "2026-12-24T12:00:00Z" };
const run = (created_at: string, extra: Partial<DeployRun> = {}): DeployRun => ({
  display_title: `deploy ${LIVE}`, head_sha: MERGED, status: "completed", conclusion: "success", created_at, ...extra,
});
const before = run("2026-12-23T19:40:54Z");
const failedAt = (hour: number) => run(`2026-12-24T${hour}:07:00Z`, { conclusion: "failure" });

test("a new version deploys the commit that is live, not a newer one that was only merged", () => {
  assert.deepEqual(nextUpdate("v0.9.29", latest, [run("2026-12-21T10:00:00Z", { display_title: `deploy ${MERGED}` }), before]), { commit: LIVE });
});

test("a run from before the commit was in its name counts by the commit it ran on", () => {
  assert.deepEqual(nextUpdate("v0.9.29", latest, [run(before.created_at, { display_title: "deploy" })]), { commit: MERGED });
});

test("nothing is deployed for the same version, or for an older one after a release was withdrawn", () => {
  assert.match(JSON.stringify(nextUpdate("v0.10.0", latest, [before])), /has the latest version/);
  assert.match(JSON.stringify(nextUpdate("v0.10.1", latest, [before])), /older than the site's/);
  assert.match(JSON.stringify(nextUpdate("v1.0.0", latest, [before])), /older than the site's/);
});

test("asked to deploy again, it does so for the same version, but still never for an older one", () => {
  assert.deepEqual(nextUpdate("v0.10.0", latest, [before], true), { commit: LIVE });
  assert.match(JSON.stringify(nextUpdate("v0.10.1", latest, [before], true)), /older than the site's/);
});

test("it stays out of the way of another deploy, running or waiting", () => {
  for (const status of ["in_progress", "queued", "waiting", "pending"]) {
    assert.match(JSON.stringify(nextUpdate("v0.9.29", latest, [run("2026-12-24T12:05:00Z", { status, conclusion: null }), before])), /running or waiting/);
  }
});

test("a version that can't be deployed is tried three times, then left to the owner", () => {
  assert.deepEqual(nextUpdate("v0.9.29", latest, [failedAt(13), failedAt(14), before]), { commit: LIVE });
  assert.match(JSON.stringify(nextUpdate("v0.9.29", latest, [failedAt(13), failedAt(14), failedAt(15), before])), /3 deploys have failed/);
  // Failures from before the release don't count.
  assert.deepEqual(nextUpdate("v0.9.29", latest, [run("2026-12-24T09:00:00Z", { conclusion: "failure" }), failedAt(13), failedAt(14), before]), { commit: LIVE });
});
