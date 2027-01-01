import type { Metadata } from "next";
import { loadRelease } from "../../lib/load-release";
import { pageMetadata } from "../../lib/page-metadata";
import { AfterDownload } from "../after-download";
import { DownloadIcon } from "../icons";
import { SendLink } from "../send-link";
import { CopyButton } from "./copy-button";
import { OpenLinked } from "./open-linked";
import styles from "./page.module.css";

export const metadata: Metadata = pageMetadata(
  "Download PoEssential for Path of Exile 1 and 2",
  "Download PoEssential, free and open source, for Path of Exile 1 and 2 on Windows and Linux: how to install it on each, what Linux needs, and how updates work.",
  "/download/",
);

// The latest release, read from GitHub just before the build (scripts/release-data.ts).
const release = loadRelease();

const REPO = "https://github.com/andrius-burba-94/PoEssential";
const GGG_POLICY = "https://www.pathofexile.com/developer/docs#policy";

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

/** A question that opens to its answer. A link to its id opens it too (see open-linked.tsx). */
function FoldOut({ id, title, children }: { id: string; title: React.ReactNode; children: React.ReactNode }) {
  return (
    <details className={styles.foldOut}>
      <summary>
        <h3>{title}</h3>
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3.5 6L8 10.5 12.5 6" />
        </svg>
      </summary>
      <div className={styles.answer} id={id}>
        {children}
      </div>
    </details>
  );
}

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
        {/* On a phone, the first block; everywhere else, the second. */}
        <div className={styles.send}>
          <SendLink className={`${styles.button} ${styles.main}`} noteClass={styles.sendNote} />
          <a href={release.windows.url}>Download for Windows ({megabytes(release.windows.size)})</a>
          <a href={release.linux.url}>Download for Linux ({megabytes(release.linux.size)})</a>
          <p className={styles.next}>
            <AfterDownload />
          </p>
        </div>
        <div className={styles.files}>
          <div>
            <a className={`${styles.button} ${styles.main}`} href={release.windows.url}>
              <DownloadIcon />
              Download for Windows
            </a>
            <p className={styles.size}>Windows 10 or 11 · {megabytes(release.windows.size)}</p>
          </div>
          <div>
            <a className={`${styles.button} ${styles.outline}`} href={release.linux.url}>
              <DownloadIcon />
              Download for Linux
            </a>
            <p className={styles.size}>AppImage · {megabytes(release.linux.size)}</p>
          </div>
          <p className={styles.next}>
            <AfterDownload />
          </p>
        </div>
      </div>

      <div className={`${styles.cols} ${styles.row}`}>
        <section aria-labelledby="install-windows">
          <h2 className={styles.title} id="install-windows">
            How to install on Windows
          </h2>
          <ol className={styles.steps}>
            <li>
              <div>Download the installer and run it.</div>
            </li>
            <li id="windows-warning" className={styles.warning}>
              {/* Two screenshots of Windows' warning go after the sentence, in this div, once the
                  owner has captured them (on phones: the second one only, or both at half width). */}
              <div>
                Windows may say <b>“Windows protected your PC”</b>, because the installer isn&apos;t
                code-signed (<a href="#unsigned">here&apos;s why</a>). Click{" "}
                <b className={styles.click}>More info</b>, then{" "}
                <b className={styles.click}>Run anyway</b>.
              </div>
            </li>
          </ol>
        </section>
        <section aria-labelledby="install-linux">
          <h2 className={styles.title} id="install-linux">
            How to install on Linux
          </h2>
          <ol className={styles.steps}>
            <li>
              <div>
                Download the AppImage and allow it to run: right-click it, open{" "}
                <b className={styles.click}>Properties</b> and tick{" "}
                <b className={styles.click}>Is executable</b> (KDE) or{" "}
                <b className={styles.click}>Executable as Program</b> (GNOME).
              </div>
            </li>
            <li>
              <div>
                Double-click it. Ubuntu and Debian need one package first: see{" "}
                <span className={styles.nowrap}>
                  <a href="#needs">what Linux needs</a>.
                </span>
              </div>
            </li>
          </ol>
        </section>
      </div>

      <section className={styles.row} aria-labelledby="first-check">
        <h2 className={styles.title} id="first-check">
          Your first item check
        </h2>
        <ol className={`${styles.steps} ${styles.across}`}>
          <li>
            <div>
              Start PoEssential, pick your game, and add your guide or your own Path of Building
              build.
            </div>
          </li>
          <li>
            <div>
              In the game&apos;s settings, choose <b>windowed fullscreen</b>, so the answer can show
              on top of the game, and set the language to <b>English</b>.
            </div>
          </li>
          <li>
            <div>
              Hover an item in your inventory and press <b>Ctrl+B</b>. The answer opens next to it.{" "}
              <b>Ctrl+G</b> shows what it sells for. If another tool already uses one of these
              hotkeys, change it in PoEssential&apos;s Settings.
            </div>
          </li>
        </ol>
      </section>

      <section className={styles.row} aria-labelledby="good-to-know">
        <h2 className={styles.title} id="good-to-know">
          Good to know
        </h2>
        <OpenLinked />
        <div className={`${styles.cols} ${styles.foldOuts}`}>
          {/* Two columns that open on their own, each read from top to bottom. */}
          <div className={styles.foldColumn}>
            <FoldOut id="allowed" title="Is it allowed?">
              <p>
                When you check or price an item, PoEssential presses Ctrl+C in the game once, as you
                could yourself, reads the item text the game copies, and puts back what you had
                copied before. The hideout hotkey (F5) sends one chat command, <code>/hideout</code>.
                Nothing reads the game&apos;s memory. Whether that&apos;s allowed is for Grinding
                Gear Games to say: <a href={GGG_POLICY}>their rules for tools</a>.
              </p>
              <p>
                To find listings, the price check asks the official trade site at addresses that
                Grinding Gear Games doesn&apos;t document for apps. Its rules say that
                reverse-engineering such addresses is against the Terms of Use. The app does this only
                when you price a unique or start a search, and you can switch live search off in
                Settings › Price check. The list of leagues comes from such an address too.
              </p>
            </FoldOut>
            <FoldOut id="unsigned" title="Why does Windows warn?">
              <p>
                The installer isn&apos;t code-signed, so Windows can&apos;t tell you who published
                it. Signing costs money every year, and PoEssential is a free, open-source app made
                by one person, with no earnings. To be sure your file is exactly the one published
                on GitHub, <a href="#check-file">check it</a>.
              </p>
            </FoldOut>
            <FoldOut id="on-my-pc" title="What does it do on my PC?">
              <p>
                It checks which window is in front, so the hotkeys work only in the game. It reads
                the item you check, your builds and imported character in Path of Building and, if
                you use them, your loot filters and the game&apos;s Build Planner guides. It never
                changes your builds. A loot filter you create is saved with your other filters. It
                never asks you to sign in. While you type a minimum in the price check, the number
                keys, full stop, comma, Backspace and Enter go to it instead of the game, until you
                press Enter or Esc or move the mouse away.
              </p>
              <p>
                The first time you start it for each game, it downloads its own copy of Path of
                Building, so you don&apos;t need to install one. That takes about 70 MB for Path of
                Exile 1 and 55 MB for Path of Exile 2. After that it goes online to load the guides
                and builds you add by link, item and passive tree pictures, the trade site&apos;s
                list of leagues and the Currency Exchange&apos;s prices, and to update itself and its
                copy of Path of Building. To find listings it sends the trade site the item&apos;s
                name or type, its rarity and state (such as corrupted), the stats you ticked with
                their minimums, and your league and search choices, without a login.
              </p>
            </FoldOut>
            <FoldOut id="maker" title="Who makes it?">
              <p>
                Andrius, who has played Path of Exile since April 2019 and Path of Exile 2 since its
                beta. All the code is public <a href={REPO}>on GitHub</a>.
              </p>
            </FoldOut>
          </div>
          <div className={styles.foldColumn}>
            <FoldOut id="needs" title="What do I need on Linux?">
              <p>
                A 64-bit PC, and Path of Exile through Steam (Proton). To open AppImages, Ubuntu and
                Debian also need <code>libfuse2</code> (Ubuntu 24.04 and later:{" "}
                <code>libfuse2t64</code>). On GNOME, the tray icon needs the AppIndicator extension.
              </p>
            </FoldOut>
            <FoldOut id="updates" title="How do updates work?">
              <p>
                When a new version is out, PoEssential asks before installing it. Updates keep your
                settings, so if you had the app before version 0.10.1, your item check may still be on
                Ctrl+D. You can also check any time in Settings › General › Updates. Older versions are on the{" "}
                <a href={`${REPO}/releases`}>releases page</a>.
              </p>
            </FoldOut>
            <FoldOut
              id="check-file"
              title={
                <>
                  Check the file <span>(optional)</span>
                </>
              }
            >
              <p>
                To be sure your download is exactly the file published on GitHub, compare its
                checksum, a code worked out from the file, with the one below.
              </p>
              <h4>Windows</h4>
              <p>Open PowerShell in the folder with the file and run:</p>
              <code className={styles.command}>(Get-FileHash .\{release.windows.name}).Hash</code>
              <p>It should print this, without the spaces:</p>
              <div className={styles.hashRow}>
                <Hash value={windowsHash} />
                <CopyButton text={windowsHash} label="Windows checksum" />
              </div>
              <h4>Linux</h4>
              <p>In a terminal, in the folder with the file, run:</p>
              <code className={styles.command}>sha256sum {release.linux.name}</code>
              <p>The first part it prints should be this, without the spaces:</p>
              <div className={styles.hashRow}>
                <Hash value={linuxHash} />
                <CopyButton text={linuxHash} label="Linux checksum" />
              </div>
            </FoldOut>
            <FoldOut id="privacy" title="Privacy and contact">
              <h4>Privacy</h4>
              <p>
                This site sets no cookies, runs no tracking script and loads nothing from other
                websites. Downloads come straight from GitHub. The web server keeps a log of visits,
                to count them and to look into problems: in full, with IP addresses, for 30 days,
                then with addresses shortened for up to a year.
              </p>
              <h4>Contact</h4>
              <p>
                Found a bug or have an idea? The buttons in the app&apos;s Settings › About open a
                GitHub issue with the details filled in, or you can{" "}
                <a href={`${REPO}/issues`}>open an issue</a> yourself. For a security problem, please{" "}
                <a href={`${REPO}/security/advisories/new`}>report it privately</a>. For anything
                else: <a href="mailto:contact@poessential.com">contact@poessential.com</a>
              </p>
            </FoldOut>
          </div>
        </div>
      </section>
    </main>
  );
}
