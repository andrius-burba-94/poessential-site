"use client";

import { usePathname } from "next/navigation";

// A top-bar link that marks itself as the current page. The pages are prerendered, so the mark is
// already in the exported HTML.
export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const here = usePathname().replace(/\/$/, "") === href.replace(/\/$/, "");
  return (
    <a href={href} aria-current={here ? "page" : undefined}>
      {children}
    </a>
  );
}
