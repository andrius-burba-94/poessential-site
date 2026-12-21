import type { NextConfig } from "next";

// Static export only: the site is plain files with no Next.js server.
// cacheComponents and partialPrefetching stay off; static export does not support them.
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
};

export default nextConfig;
