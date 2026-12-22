import type { Metadata } from "next";

// Not listed in the sitemap, no canonical address or link preview. Next.js marks this page
// noindex itself.
export const metadata: Metadata = {
  title: "Page not found · PoEssential",
  description: "There's nothing at this address.",
};

export default function NotFound() {
  return (
    <main className="notfound">
      <h1 className="display">Page not found</h1>
      <p className="intro">There&apos;s nothing at this address.</p>
      <p className="notfound-home">
        <a href="/">Go to the home page</a>
      </p>
    </main>
  );
}
