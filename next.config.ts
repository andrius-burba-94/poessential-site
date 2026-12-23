import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import type { NextConfig } from "next";

/** Eight characters that change when any file in public/images/ does (app/pictures.ts). */
function picturesVersion(): string {
  const folder = join(process.cwd(), "public", "images");
  const hash = createHash("sha256");
  for (const file of (readdirSync(folder, { recursive: true }) as string[]).sort()) {
    if (file.endsWith(".webp")) hash.update(readFileSync(join(folder, file)));
  }
  return hash.digest("hex").slice(0, 8);
}

// Static export only: the site is plain files with no Next.js server.
// cacheComponents and partialPrefetching stay off; static export does not support them.
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  env: { PICTURES: picturesVersion() },
};

export default nextConfig;
