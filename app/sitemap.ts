import type { MetadataRoute } from "next";
import { SITE } from "../lib/page-metadata";

// Written to out/sitemap.xml at build time (static export). The not-found page is not listed.
export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/features/", "/download/"].map((path) => ({ url: `${SITE}${path}` }));
}
