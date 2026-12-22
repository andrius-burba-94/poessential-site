import type { Metadata } from "next";
import Link from "next/link";
import { preload } from "react-dom";
import { SITE } from "../lib/page-metadata";
import "./globals.css";
import styles from "./layout.module.css";
import { BrandMark } from "./brand-mark";
import { NavLink } from "./nav-link";

// The bare domain, so canonical addresses and link-preview pictures are absolute. Each page sets
// its own title and description (lib/page-metadata.ts).
export const metadata: Metadata = {
  metadataBase: new URL(SITE),
};

const FONT = "/fonts/archivo-variable-latin.woff2";

// Internal links use prefetch={false}: the export names prefetch files differently from what the
// router asks for, which logs a 404 (docs/PLAN.md section 2).
export default function RootLayout({ children }: LayoutProps<"/">) {
  preload(FONT, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });

  return (
    <html lang="en">
      <body>
        <div className={styles.shell}>
          <header className={styles.topbar}>
            <Link href="/" prefetch={false} className={styles.name}>
              <BrandMark />
              PoEssential
            </Link>
            <nav aria-label="Main" className={styles.links}>
              <NavLink href="/features/">Features</NavLink>
              <NavLink href="/download/">Download</NavLink>
              <a href="https://github.com/andrius-burba-94/PoEssential">GitHub</a>
            </nav>
          </header>
          {children}
          <footer className={styles.footer}>
            <p>
              This product isn&apos;t affiliated with or endorsed by Grinding Gear Games in any way.
            </p>
            <p className={styles.footerLinks}>
              <a href="https://github.com/andrius-burba-94/PoEssential/blob/main/LICENSE">
                MIT License
              </a>
              <Link href="/download/#privacy" prefetch={false}>
                Privacy and contact
              </Link>
            </p>
          </footer>
        </div>
      </body>
    </html>
  );
}
