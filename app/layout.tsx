import type { Metadata } from "next";
import Link from "next/link";
import { preload } from "react-dom";
import "./globals.css";
import styles from "./layout.module.css";

export const metadata: Metadata = {
  title: "PoEssential",
  description:
    "PoEssential helps you follow your build guide while you play Path of Exile 1 and 2. Check any item with one key, with numbers from Path of Building. Free and open source, for Windows and Linux.",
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
              <span className={styles.mark} aria-hidden="true" />
              PoEssential
            </Link>
            <nav aria-label="Main" className={styles.links}>
              <Link href="/features/" prefetch={false}>
                Features
              </Link>
              <Link href="/download/" prefetch={false}>
                Download and safety
              </Link>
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
