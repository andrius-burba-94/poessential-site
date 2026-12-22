// The head of every listed page: its title and description, the canonical address on the bare
// domain, and the same words for link previews (Open Graph and X/Twitter), with one picture.
import type { Metadata } from "next";

export const SITE = "https://poessential.com";

const PREVIEW_IMAGE = {
  url: "/og.png",
  width: 1200,
  height: 630,
  alt: "PoEssential: Follow your build guide while you play. The in-game panel says Keep for a ring, a strong match, with full DPS up 5.8 percent.",
};

/** `path` is the page's address on the site, with its trailing slash: "/", "/features/". */
export function pageMetadata(title: string, description: string, path: string): Metadata {
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: "PoEssential",
      title,
      description,
      url: path,
      images: [PREVIEW_IMAGE],
    },
    twitter: { card: "summary_large_image", title, description, images: [PREVIEW_IMAGE] },
  };
}
