"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// A top-bar link that marks itself as the current page. The pages are prerendered, so the mark is
// already in the exported HTML. No prefetch: see the note in layout.tsx.
export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const here = usePathname().replace(/\/$/, "") === href.replace(/\/$/, "");
  return (
    <Link href={href} prefetch={false} aria-current={here ? "page" : undefined}>
      {children}
    </Link>
  );
}
