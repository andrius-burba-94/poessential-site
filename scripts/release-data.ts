// Runs before `next build` and `next dev` (npm prebuild and predev), and as its own CI step.
// Removes any earlier out/, reads the latest PoEssential release from GitHub, checks it, and
// writes data/release.json for the pages. On any failure it prints one sentence and exits with
// code 1, which stops the build or the dev server.
//
// GITHUB_TOKEN, when set (CI passes the workflow's own read-only token), is sent with the request
// and never printed.

import { fileURLToPath } from "node:url";
import { updateReleaseData } from "../lib/release-fetch.ts";

const OUT_FILE = fileURLToPath(new URL("../data/release.json", import.meta.url));
const SITE_DIR = fileURLToPath(new URL("../out", import.meta.url));
const token = process.env.GITHUB_TOKEN || undefined;

try {
  const release = await updateReleaseData(OUT_FILE, { token, removeFirst: [SITE_DIR] });
  console.log(`Release data: ${release.tag_name}, published ${release.published_at}.`);
} catch (error) {
  let message = error instanceof Error ? error.message : String(error);
  // Belt and braces: the token is never put in a message, but make sure it cannot be printed.
  if (token) message = message.split(token).join("***");
  console.error(`Release data failed, so the build or dev server stops: ${message}`);
  process.exitCode = 1;
}
