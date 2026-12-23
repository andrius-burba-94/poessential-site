import { test } from "node:test";
import assert from "node:assert/strict";
import { nextUpdate, type DeployRun } from "./site-update.ts";

const latest = { tag_name: "v0.10.0", published_at: "2026-12-24T12:00:00Z" };
const run = (created_at: string, status = "completed"): DeployRun => ({ status, created_at });
const before = run("2026-12-23T19:40:54Z");
const since = (n: number) => [...Array.from({ length: n }, (_, i) => run(`2026-12-24T1${i + 3}:07:00Z`)), before];
const reason = (...args: Parameters<typeof nextUpdate>) => {
  const next = nextUpdate(...args);
  return "wait" in next ? next.wait : `deploys ${next.version}`;
};

test("a new version goes on the site", () => {
  assert.deepEqual(nextUpdate("v0.9.29", latest, [before]), { version: "v0.10.0" });
});

test("nothing happens for the same version, or for an older one after a release was withdrawn", () => {
  assert.match(reason("v0.10.0", latest, [before]), /has the latest version/);
  assert.match(reason("v0.10.1", latest, [before]), /older than the site's/);
  assert.match(reason("v1.0.0", latest, [before]), /older than the site's/);
});

test("it stays out of the way of another deploy, running or waiting", () => {
  for (const status of ["in_progress", "queued", "waiting", "pending", "requested"]) {
    assert.match(reason("v0.9.29", latest, [run("2026-12-24T12:05:00Z", status), before]), /running or waiting/);
    assert.match(reason("v0.9.29", latest, [run("2026-12-24T12:05:00Z", status), before], true), /running or waiting/);
  }
});

test("a version is tried three times, however the deploys ended, then left to the owner", () => {
  assert.equal(reason("v0.9.29", latest, since(2)), "deploys v0.10.0");
  assert.match(reason("v0.9.29", latest, since(3)), /3 deploys since v0\.10\.0 .* "again" ticked/);
});

test("asked to do it again, it does so for the same version and after three tries, but never for an older one", () => {
  assert.equal(reason("v0.10.0", latest, since(1), true), "deploys v0.10.0");
  assert.equal(reason("v0.9.29", latest, since(5), true), "deploys v0.10.0");
  assert.match(reason("v0.10.1", latest, [before], true), /older than the site's/);
});
