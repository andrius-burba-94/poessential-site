import type { Metadata } from "next";
import Link from "next/link";
import { loadRelease } from "../lib/load-release";
import { shortSha } from "../lib/release";
import { pageMetadata } from "../lib/page-metadata";
import styles from "./page.module.css";

export const metadata: Metadata = pageMetadata(
  "PoEssential · Follow your build guide while you play",
  "PoEssential helps you follow your build guide while you play Path of Exile 1 and 2. One key checks any item, with numbers from Path of Building. Free, open source, Windows and Linux.",
  "/",
);

// The latest release, read from GitHub just before the build (scripts/release-data.ts).
const release = loadRelease();

// The panels are drawn at 1410 px wide (three times size). On a computer the Keep panel is
// min(100vh - 296px, 800px, 67vw - 360px) tall, at least 300px, so its width is 0.6474 of that;
// the Skip panel works out to the same width. Stacked under the text (701 to 900px, and up to
// 1000px on windows at least as tall as wide) the height may also grow by width, to
// min(70vw, 600px), and is capped so both panels stay inside the column: 0.6474 x 0.94 x the
// column (92vw there) = 56vw; 0.6474 x 70vw = 45.4vw, 0.6474 x 600px = 389px. On a phone (700px
// and below) the panel spans the column.
// If the panels are captured again at a new shape, update --panel-ratio in page.module.css and
// these numbers together.
const STACKED =
  "clamp(195px, min(max(calc(64.8vh - 191px), min(45.4vw, 389px)), 56.1vw), 518px)";
const PANEL_SIZES = [
  "(max-width: 700px) calc(100vw - 40px)",
  `(max-width: 900px) ${STACKED}`,
  `(max-width: 1000px) and (max-aspect-ratio: 1/1) ${STACKED}`,
  "clamp(195px, min(calc(64.8vh - 191px), calc(43.4vw - 233px)), 518px)",
].join(", ");

const features = [
  ["Item check", "Keep, Craft, Maybe or Skip, and why."],
  ["Passive tree", "Your tree beside the guide's."],
  ["Guide gap", "Why you're weaker, and what to fix first."],
  ["Patch impact", "What an update changed for your build."],
  ["Loot filter", "Highlights your build's bases and uniques."],
] as const;

export default function Home() {
  return (
    <>
      <main className={styles.hero}>
        <div className={styles.lead}>
          <h1 className={`display ${styles.headline}`}>
            Follow your <span className={styles.gold}>build guide</span>{" "}
            <span className={styles.nowrap}>while you play.</span>
          </h1>
          <p className={`intro ${styles.sentence}`}>
            Hover an item in Path of Exile 1 or 2, press one key, and know whether to keep it.
            Checked against your build guide, with numbers from Path of Building.
          </p>
          <div className={styles.buttons}>
            <a className={styles.main} href={release.windows.url}>
              <svg width="20" height="20" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8 2v8" />
                <path d="M4.5 7L8 10.5 11.5 7" />
                <path d="M3 13.5h10" />
              </svg>
              Download for Windows
            </a>
            <a className={styles.outline} href={release.linux.url}>
              Linux AppImage
            </a>
          </div>
          <p className={styles.fine}>
            Free and open source · Version {release.version}, {release.date} ·{" "}
            <span className={styles.nowrap}>SHA-256 {shortSha(release.windows.sha256)}</span>
            <br />
            One key press, one item copy; nothing reads the game&apos;s memory. Windows may warn
            about the unsigned installer:{" "}
            <Link href="/download/#windows-warning" prefetch={false}>
              here&apos;s why
            </Link>
            .
          </p>
        </div>

        <figure className={styles.figure}>
          <div className={styles.crop}>
            <img
              className={styles.keep}
              src="/images/panel-keep-940.webp"
              srcSet="/images/panel-keep-470.webp 470w, /images/panel-keep-700.webp 700w, /images/panel-keep-940.webp 940w, /images/panel-keep-1050.webp 1050w, /images/panel-keep-1410.webp 1410w"
              sizes={PANEL_SIZES}
              width={1410}
              height={2178}
              alt="The in-game panel for a ring: Keep, a strong match, with full DPS up 5.8 percent, life up 68 and EHP up 3.1 percent, and 3 of the guide's 4 stats on it, with a bench craft for the missing mana"
              fetchPriority="high"
              decoding="async"
            />
            <img
              className={styles.skip}
              src="/images/panel-skip-940.webp"
              srcSet="/images/panel-skip-470.webp 470w, /images/panel-skip-700.webp 700w, /images/panel-skip-940.webp 940w, /images/panel-skip-1050.webp 1050w, /images/panel-skip-1410.webp 1410w"
              sizes={PANEL_SIZES}
              width={1410}
              height={1701}
              alt="The in-game panel for a body armour: Skip, fire resistance below the cap, with full DPS down 14.9 percent"
              loading="lazy"
              decoding="async"
            />
          </div>
          <figcaption className={styles.caption}>
            The in-game panel, drawn by the app&apos;s own code with its sample items.
          </figcaption>
        </figure>
      </main>

      <section className={styles.features} aria-label="Features">
        {features.map(([title, text]) => (
          <div key={title}>
            <h2 className={styles.featureTitle}>{title}</h2>
            <p className={styles.featureText}>{text}</p>
          </div>
        ))}
        <Link href="/features/" prefetch={false} className={styles.more}>
          See every feature
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 8h10" />
            <path d="M9 4l4 4-4 4" />
          </svg>
        </Link>
      </section>
    </>
  );
}
