// Build-time only: reads data/release.json, written by scripts/release-data.ts before every build,
// and checks it again with the same strict parser before any page uses it.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseRelease, type Release } from "./release";

export function loadRelease(): Release {
  const file = join(process.cwd(), "data", "release.json");
  let text: string;
  try {
    text = readFileSync(file, "utf8");
  } catch {
    throw new Error(
      "data/release.json is missing; run the build through npm (npm run build or npm run dev), which fetches the release first.",
    );
  }
  return parseRelease(JSON.parse(text));
}
