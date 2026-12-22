// Runs straight after `next build`, as the second half of `npm run build:site`. Writes the
// Content-Security-Policy into every page in out/ (lib/page-policy.ts). On any failure it says why
// and exits with code 1: the pages in out/ must then not be published.

import { fileURLToPath } from "node:url";
import { writePolicies } from "../lib/page-policy.ts";

try {
  const pages = await writePolicies(fileURLToPath(new URL("../out", import.meta.url)));
  console.log(`Page policy: written into ${pages.length} pages.`);
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Page policy failed, so this build must not be published: ${message}`);
  process.exitCode = 1;
}
