import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page not found · PoEssential",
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
