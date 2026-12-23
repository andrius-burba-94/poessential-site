import type { Metadata } from "next";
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

// Browsers keep the font for 30 days, so a changed font needs a new file name (also in globals.css).
const FONT = "/fonts/archivo-variable-latin.woff2";

// Links between pages are ordinary <a> links. The framework's own kind shows nothing while a slow
// page loads, and loses the keyboard's place after a jump to a section (audit of December 2026).
export default function RootLayout({ children }: LayoutProps<"/">) {
  preload(FONT, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });

  return (
    <html lang="en">
      <body>
        <div className={styles.shell}>
          <header className={styles.topbar}>
            <a href="/" className={styles.name}>
              <BrandMark />
              PoEssential
            </a>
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
              <a href="/download/#privacy">Privacy and contact</a>
            </p>
          </footer>
        </div>
      </body>
    </html>
  );
}
