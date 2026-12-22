import type { Metadata } from "next";
import { loadRelease } from "../../lib/load-release";
import { pageMetadata } from "../../lib/page-metadata";
import { CopyButton } from "./copy-button";
import styles from "./page.module.css";

export const metadata: Metadata = pageMetadata(
  "Download · PoEssential",
  "Download PoEssential, free and open source, for Path of Exile 1 and 2 on Windows and Linux: how to install it on each, what Linux needs, and how updates work.",
  "/download/",
);

// The latest release, read from GitHub just before the build (scripts/release-data.ts).
const release = loadRelease();

const REPO = "https://github.com/andrius-burba-94/PoEssential";

/** Bytes as whole megabytes (1 MB = 1,048,576 bytes), the way Windows and file managers count. */
const megabytes = (bytes: number) => `${Math.round(bytes / 1048576)} MB`;

/** A checksum in eight groups of eight characters, so it is easy to compare by eye. */
function Hash({ value }: { value: string }) {
  return (
    <code className={styles.hash}>
      {value.match(/.{8}/g)?.map((group, i) => <span key={i}>{group}</span>)}
    </code>
  );
}

const PICK_GAME =
  "Pick your game. A short tour (five clips, skippable) shows the basics, then add your guide or your own Path of Building build.";

export default function Download() {
  const windowsHash = release.windows.sha256.toUpperCase();
  const linuxHash = release.linux.sha256;

  return (
    <main className={styles.page}>
      <div className={`${styles.cols} ${styles.hero}`}>
        <div className={styles.lead}>
          <h1 className="display">Download PoEssential.</h1>
          <p className="intro">
            Free and open source, for Path of Exile 1 and 2 on{" "}
            <span className={styles.nowrap}>Windows and Linux.</span>
          </p>
          <p className={styles.version}>
            Version {release.version} · {release.date}
          </p>
        </div>
        <div className={styles.files}>
          <section className={styles.file} aria-labelledby="windows">
            <h2 className={styles.platform} id="windows">
              Windows <small>10 or 11</small>
            </h2>
            <div className={styles.get}>
              <a className={`${styles.button} ${styles.main}`} href={release.windows.url}>
                <svg width="20" height="20" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M8 2v8" />
                  <path d="M4.5 7L8 10.5 11.5 7" />
                  <path d="M3 13.5h10" />
                </svg>
                Download for Windows
              </a>
              <p className={styles.size}>{megabytes(release.windows.size)}</p>
            </div>
          </section>
          <section className={styles.file} aria-labelledby="linux">
            <h2 className={styles.platform} id="linux">
              Linux
            </h2>
            <div className={styles.get}>
              <a className={`${styles.button} ${styles.outline}`} href={release.linux.url}>
                Linux AppImage
              </a>
              <p className={styles.size}>{megabytes(release.linux.size)}</p>
            </div>
          </section>
        </div>
      </div>

      <div className={`${styles.cols} ${styles.row}`}>
        <section aria-labelledby="install-windows">
          <h2 className={styles.label} id="install-windows">
            How to install on Windows
          </h2>
          <ol className={styles.steps}>
            <li>
              <span>Download the installer and run it.</span>
            </li>
            <li id="windows-warning" className={styles.warning}>
              {/* Two screenshots of Windows' warning go after the sentence, in this div, once the
                  owner has captured them (on phones: the second one only, or both at half width). */}
              <div>
                Windows may say <b>“Windows protected your PC”</b>, because the installer
                isn&apos;t code-signed. Click <b className={styles.click}>More info</b>, then{" "}
                <b className={styles.click}>Run anyway</b>.
              </div>
            </li>
            <li>
              <span>{PICK_GAME}</span>
            </li>
          </ol>
        </section>
        <section aria-labelledby="install-linux">
          <h2 className={styles.label} id="install-linux">
            How to install on Linux
          </h2>
          <ol className={styles.steps}>
            <li>
              <span>
                Download the AppImage and allow it to run: right-click it ›{" "}
                <b className={styles.click}>Properties</b> and tick{" "}
                <b className={styles.click}>Is executable</b> (KDE) or{" "}
                <b className={styles.click}>Executable as Program</b> (GNOME), then double-click
                it.
              </span>
            </li>
            <li>
              <span>{PICK_GAME}</span>
            </li>
          </ol>
          <div className={styles.needs}>
            <h3 className={styles.label}>What Linux needs</h3>
            <p>
              A 64-bit PC, and Path of Exile through Steam (Proton). Path of Building isn&apos;t
              needed: PoEssential downloads its own copy. Ubuntu and Debian also need{" "}
              <code>libfuse2</code> (Ubuntu 24.04 and later: <code>libfuse2t64</code>). On GNOME,
              the tray icon needs the AppIndicator extension.
            </p>
          </div>
        </section>
      </div>

      <div className={`${styles.cols} ${styles.row} ${styles.notes}`}>
        <section aria-labelledby="before-you-play">
          <h2 id="before-you-play">Before you play</h2>
          <p>Play in windowed fullscreen. Otherwise the panel can&apos;t show on top of the game.</p>
        </section>
        <section aria-labelledby="updates">
          <h2 id="updates">Updates</h2>
          <p>
            When a new version is out, PoEssential asks before installing it. You can also check
            any time in Settings › General › Updates. Older versions are on the{" "}
            <a href={`${REPO}/releases`}>releases page</a>.
          </p>
        </section>
      </div>

      <details id="check" className={styles.check}>
        <summary>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 3.5L10.5 8 6 12.5" />
          </svg>
          <h2>
            Check the file <span>(optional)</span>
          </h2>
        </summary>
        <div className={`${styles.cols} ${styles.checkBody}`}>
          <p className={styles.checkIntro}>
            To be sure your download is exactly the file published on GitHub, compare its checksum
            with the one below.
          </p>
          <div>
            <h3>Windows</h3>
            <p>Open PowerShell in the folder with the file and run:</p>
            <code className={styles.command}>(Get-FileHash .\{release.windows.name}).Hash</code>
            <p>It should print:</p>
            <div className={styles.hashRow}>
              <Hash value={windowsHash} />
              <CopyButton text={windowsHash} label="Windows checksum" />
            </div>
          </div>
          <div>
            <h3>Linux</h3>
            <p>In a terminal, in the folder with the file, run:</p>
            <code className={styles.command}>sha256sum {release.linux.name}</code>
            <p>The first part it prints should match:</p>
            <div className={styles.hashRow}>
              <Hash value={linuxHash} />
              <CopyButton text={linuxHash} label="Linux checksum" />
            </div>
          </div>
        </div>
      </details>

      <div id="privacy" className={`${styles.cols} ${styles.row} ${styles.notes} ${styles.pair}`}>
        <section aria-labelledby="privacy-heading">
          <h2 id="privacy-heading">Privacy</h2>
          <p>
            This site sets no cookies, runs no tracking script and loads nothing from other
            websites. Downloads come straight from GitHub. The web server keeps a log of visits, to
            count them and to look into problems: in full, with IP addresses, for 30 days, then
            with addresses shortened for up to a year.
          </p>
        </section>
        <section aria-labelledby="contact">
          <h2 id="contact">Contact</h2>
          <p>
            Found a bug or have an idea? <a href={`${REPO}/issues`}>Open an issue</a> on GitHub.
            For anything else: <a href="mailto:contact@poessential.com">contact@poessential.com</a>
          </p>
        </section>
      </div>
    </main>
  );
}
