import type { Metadata } from "next";
import Link from "next/link";

// Not listed in the sitemap, no canonical address or link preview. Next.js marks this page
// noindex itself.
export const metadata: Metadata = {
  title: { absolute: "Page not found · PoEssential" },
  description: "There's nothing at this address.",
};

export default function NotFound() {
  return (
    <main className="notfound">
      <h1 className="display">Page not found</h1>
      <p className="intro">There&apos;s nothing at this address.</p>
      <p className="notfound-home">
        {/* No prefetch: the export names prefetch files differently from what the router asks for. */}
        <Link href="/" prefetch={false}>
          Go to the home page
        </Link>
      </p>
    </main>
  );
}
