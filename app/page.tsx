import type { Metadata } from "next";
import { loadRelease } from "../lib/load-release";
import { pageMetadata } from "../lib/page-metadata";
import { AfterDownload } from "./after-download";
import { DownloadIcon } from "./icons";
import { SendLink } from "./send-link";
import { Showcase } from "./showcase";
import styles from "./page.module.css";

export const metadata: Metadata = pageMetadata(
  "PoEssential · Follow your Path of Exile guide while you play",
  "PoEssential helps you follow your build guide while you play Path of Exile 1 and 2. One hotkey checks any item, with numbers from Path of Building. Free, open source, Windows and Linux.",
  "/",
);

// The latest release, read from GitHub just before the build (scripts/release-data.ts).
const release = loadRelease();

const whatNext = (
  <AfterDownload>
    Windows may warn about the unsigned installer:{" "}
    <a href="/download/#windows-warning">what to click</a>
  </AfterDownload>
);

const actions = (
  <>
    <ul className={styles.audience}>
      <li>
        <b>Following a guide?</b> It shows which of the guide&apos;s stats the item has or lacks.
      </li>
      <li>
        <b>Playing your own build?</b> It shows what the item does to your DPS, life and EHP, worked
        out by Path of Building.
      </li>
    </ul>
    {/* On a touch phone, the first block; everywhere else, the second. */}
    <div className={styles.send}>
      <SendLink className={styles.main} noteClass={styles.sendNote} />
      <a href={release.windows.url}>Download for Windows</a>
      <a href={release.linux.url}>Download for Linux</a>
      {/* Right under the links there, so the answer to a press is on the first screen. */}
      <p className={styles.sendNext}>{whatNext}</p>
    </div>
    <div className={styles.buttons}>
      <a className={styles.main} href={release.windows.url}>
        <DownloadIcon />
        Download for Windows
      </a>
      <a className={styles.outline} href={release.linux.url}>
        Download for Linux
      </a>
    </div>
    <p className={styles.fine}>
      <span>
        Free and open source · Version {release.version}, {release.date} ·{" "}
        <a href="/download/#allowed">Is it allowed?</a>
      </span>
      <span className={styles.fineNext}>{whatNext}</span>
    </p>
  </>
);

export default function Home() {
  return (
    <Showcase actions={actions}>
      <h1 className={`display ${styles.headline}`}>
        Follow your <span className={styles.gold}>build guide</span>{" "}
        <span className={styles.lastLine}>while you play.</span>
      </h1>
      <p className={`intro ${styles.sentence}`}>
        A free app for Path of Exile 1 and 2. Hover an item in your inventory, press Ctrl+D, and see
        whether to keep it.
      </p>
    </Showcase>
  );
}
