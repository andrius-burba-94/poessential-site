import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Page not found · PoEssential",
};

export default function NotFound() {
  return (
    <main>
      <h1>Page not found</h1>
      <p>There&apos;s nothing at this address.</p>
      <p>
        <a href="/">Go to the home page</a>
      </p>
    </main>
  );
}
