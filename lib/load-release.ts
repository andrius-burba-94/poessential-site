// Build-time only: reads data/release.json, written by scripts/release-data.ts before every build,
// and checks it again with the same strict parser before any page uses it.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseRelease, type Release } from "./release.ts";

export function loadRelease(file = join(process.cwd(), "data", "release.json")): Release {
  let text: string;
  try {
    text = readFileSync(file, "utf8");
  } catch {
    throw new Error(
      "data/release.json is missing; run the build through npm (npm run build or npm run dev), which fetches the release first.",
    );
  }
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error("data/release.json is not valid JSON; run npm run build again to fetch the release afresh.");
  }
  return parseRelease(raw);
}
