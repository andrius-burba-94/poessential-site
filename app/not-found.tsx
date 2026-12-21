import type { Metadata } from "next";
import Link from "next/link";
import styles from "./not-found.module.css";

export const metadata: Metadata = {
  title: "Page not found · PoEssential",
};

export default function NotFound() {
  return (
    <main className={styles.main}>
      <h1 className={styles.headline}>Page not found</h1>
      <p className={styles.text}>There&apos;s nothing at this address.</p>
      <p className={styles.home}>
        {/* No prefetch: the export names prefetch files differently from what the router asks for. */}
        <Link href="/" prefetch={false}>
          Go to the home page
        </Link>
      </p>
    </main>
  );
}
