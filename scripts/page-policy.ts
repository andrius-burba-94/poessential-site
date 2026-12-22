// Runs straight after `next build`, as the second half of `npm run build:site`. Writes the
// Content-Security-Policy into every page in out/ and checks it (lib/page-policy.ts). On any failure
// it prints one sentence and exits with code 1: the pages in out/ must then not be published.

import { fileURLToPath } from "node:url";
import { writePolicies } from "../lib/page-policy.ts";

const SITE_DIR = fileURLToPath(new URL("../out", import.meta.url));

try {
  for (const { page, scripts, bytes } of await writePolicies(SITE_DIR)) {
    console.log(`Page policy: ${page}, ${scripts} inline scripts, ${bytes} bytes.`);
  }
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Page policy failed, so this build must not be published: ${message}`);
  process.exitCode = 1;
}
