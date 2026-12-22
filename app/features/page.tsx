import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata } from "../../lib/page-metadata";
import styles from "./page.module.css";

export const metadata: Metadata = pageMetadata(
  "Features · PoEssential",
  "What PoEssential does, for Path of Exile 1 and 2: the item check against your guide, your guide at a glance, item targets, the passive tree, guide gap, patch impact and the loot filter.",
  "/features/",
);

const FEATURES_DOC = "https://github.com/andrius-burba-94/PoEssential/blob/main/docs/features.md";

// The in-game panel is the home page's Skip panel: the same files, drawn at three times size.
// Its width (see .panel in the CSS): the whole column on a phone; up to 1100px 42vw; wider, up to
// 32vw between 360 and 640px. Both cap it by the window's height: (100vh - 210px) x 0.829.
const PANEL_SIZES = [
  "(max-width: 700px) calc(100vw - 40px)",
  "(max-width: 1100px) min(42vw, calc((100vh - 210px) * 0.829))",
  "min(clamp(360px, 32vw, 640px), calc((100vh - 210px) * 0.829))",
].join(", ");

// Tool pictures: the whole column up to 1100px (92vw); wider, 7/12 of the column after the gap,
// at most 906px. Up to 520px wide a tighter crop is shown across the column.
const PHONE = "(max-width: 520px)";
const SHOT_SIZES = "(max-width: 1100px) 92vw, min(50.8vw, 906px)";
const PHONE_SIZES = "calc(100vw - 40px)";
const SHOT_WIDTHS = [640, 960, 1280, 1600, 2048];

interface Picture {
  file: string;
  width: number;
  height: number;
  phone: { width: number; height: number; widths: number[] };
  alt: string;
  caption?: string;
}

interface Tool {
  id: string;
  title: string;
  summary: string;
  points: [string, string][];
  picture: Picture;
}

const srcset = (file: string, widths: number[]) =>
  widths.map((w) => `/images/features/${file}-${w}.webp ${w}w`).join(", ");

const TOOLS: Tool[] = [
  {
    id: "glance",
    title: "Your guide at a glance",
    summary:
      "The guide's gear, weapon sets, flasks, charms, jewels and gems on one screen, laid out like your inventory.",
    points: [
      ["The right stage for your level.", "Click Match my character's level and PoEssential picks the stage that fits your character."],
      ["Guides stay up to date.", "Guides added from a link pick up the author's changes. Your own edits stay."],
      ["More than one character.", "Keep your main, an alt and a friend's build side by side."],
    ],
    picture: {
      file: "main-window",
      width: 2952,
      height: 2100,
      phone: { width: 1616, height: 2224, widths: [480, 720, 1080, 1290, 1616] },
      alt: "The main window: the guide Ice Shot Deadeye at its Early maps stage and your character at the top, the guide's gear laid out like an inventory, and its skill gems beside it.",
    },
  },
  {
    id: "targets",
    title: "Item targets",
    summary: "Pick a slot and decide what counts as a good item there.",
    points: [
      ["Your rules, per slot.", "Must-have and nice-to-have stats, the base, or a specific unique. No guide? Make your own wishlist."],
      ["Shop for it on the trade site.", "Tick the stats and bases you want and click Open the search. PoEssential only opens the page; buying is up to you."],
      ["Choose how strict the check is.", "Decide how close to the guide a roll has to be: as good as the guide's or better, or up to one or two tiers lower."],
    ],
    picture: {
      file: "item-targets",
      width: 2562,
      height: 2505,
      phone: { width: 2112, height: 1336, widths: [480, 720, 1080, 1290, 2112] },
      alt: "Item targets for a bow: four stats marked Must or Nice with their minimum rolls, and a trade search with two stats and the base ticked, Instant Buyout and the current league.",
    },
  },
  {
    id: "tree",
    title: "Passive tree",
    summary: "Your tree and the guide's, side by side. Click passives to see what they change.",
    points: [
      ["Try passives.", "Click passives to try changes and see what they do to your DPS, life and defences. Nothing is saved to your build."],
      ["Levelling path.", "Maxroll guides bring their levelling path: step through the order the guide takes its passives in, on its tree or over yours."],
      ["Ready for Path of Exile 2 1.0.", "The 1.0 passive tree and the new Duelist and Shadow classes."],
    ],
    picture: {
      file: "passive-tree",
      width: 2922,
      height: 1416,
      phone: { width: 1300, height: 1164, widths: [480, 720, 1080, 1300] },
      alt: "A made-up sample tree: your tree with the guide's passives shown. The pointer is on Master of Life, a notable the guide has; taking it adds 0.7 percent Effective HP and 10 life, and with the 2 passives on the way 2.4 percent DPS too. Your numbers are listed beside it.",
      caption: "A made-up sample tree. The app shows your game's real passive tree.",
    },
  },
  {
    id: "gap",
    title: "Guide gap",
    summary: "Why your character is weaker than the guide, and what to fix first.",
    points: [
      ["What to fix first.", "Path of Building tries each piece of the guide on your character, one at a time, and ranks what to fix first, by damage or by defence."],
      ["Missing mods and gems.", "Each line shows its numbers, and which missing mods or gems matter most."],
      ["From any line.", "Track in game, Trade search or Edit slot rule."],
    ],
    picture: {
      file: "guide-gap",
      width: 3192,
      height: 2004,
      phone: { width: 1812, height: 2376, widths: [480, 720, 1080, 1290, 1812] },
      alt: "Guide gap: what to fix first, ranked by damage. Upgrading the off hand is worth 109 percent more damage; beside the list, the off hand's missing mods with what each adds, and buttons for Tracking in game, Trade search and Edit slot rule.",
    },
  },
  {
    id: "patch",
    title: "Patch impact",
    summary: "What the latest Path of Exile update changed for your build.",
    points: [
      ["Before and after.", "Your build (or the guide's) is calculated before and after the update."],
      ["What changed for your build.", "Each change your build uses (a skill, an item base, a unique, a passive) is put back on its own to show what it does to your DPS, life and EHP."],
      ["A desktop notification.", "When an update changes your numbers, PoEssential says so once, after you leave the game."],
    ],
    picture: {
      file: "patch-impact",
      width: 3192,
      height: 1872,
      phone: { width: 1812, height: 1200, widths: [480, 720, 1080, 1290, 1812] },
      alt: "Patch impact: this update gave your build 9.3 percent damage and cost 1.7 percent EHP. The three changes it used, biggest first, with the first one, Poisonburst Arrow, opened.",
    },
  },
  {
    id: "filter",
    title: "Loot filter",
    summary: "Highlights your build's bases and uniques on top of the filter you already use.",
    points: [
      ["Preview your drops.", "A preview shows how your drops will look on the ground before you create it."],
      ["Pick how they look.", "Choose the colours, label size, beam, minimap icon and sound for each kind of drop."],
      ["Less clutter while levelling.", "Choose when white and blue items on your build's bases light up."],
    ],
    picture: {
      file: "loot-filter",
      width: 2952,
      height: 2244,
      phone: { width: 1452, height: 2544, widths: [480, 720, 1080, 1290, 1452] },
      alt: "The loot filter: a preview of drops on the ground, with build uniques, build bases and similar bases outlined, and the filter's settings beside it.",
    },
  },
];

function DownloadIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 2v8" />
      <path d="M4.5 7L8 10.5 11.5 7" />
      <path d="M3 13.5h10" />
    </svg>
  );
}

export default function Features() {
  return (
    <main className={styles.page}>
      <div className={styles.hero}>
        <div className={styles.lead}>
          <h1 className={`display ${styles.headline}`}>What you get.</h1>
          <p className={`intro ${styles.sentence}`}>
            What PoEssential does, for <span className={styles.nowrap}>Path of Exile 1 and 2.</span>
          </p>
          <p className={styles.fine}>Every picture is PoEssential&apos;s own screen, filled with sample data.</p>
          <Link href="/download/" prefetch={false} className={`${styles.button} ${styles.phoneOnly}`}>
            <DownloadIcon />
            Download
          </Link>
          <section className={styles.how} aria-labelledby="how">
            <h2 className={styles.label} id="how">
              How it works
            </h2>
            <ol className={styles.steps}>
              <li>
                <span>
                  <b>Add your guide.</b>{" "}
                  Paste a link from pobb.in, poe.ninja, Maxroll, Mobalytics and
                  friends, or a Path of Building code.
                </span>
              </li>
              <li>
                <span>
                  <b>Add your character.</b>{" "}
                  From Path of Building. It&apos;s optional, but that&apos;s
                  where the numbers come from.
                </span>
              </li>
              <li>
                <span>
                  <b>In game, hover an item and press Ctrl+D.</b>{" "}
                  You get an answer: Keep, Craft, Maybe or
                  Skip, and why.
                </span>
              </li>
            </ol>
            <p className={styles.noGuide}>
              <b>No guide?</b> Add your character from Path of Building and make your own list for
              each slot.
            </p>
          </section>
        </div>
        <figure className={styles.panel}>
          <img
            src="/images/panel-skip-700.webp"
            srcSet="/images/panel-skip-470.webp 470w, /images/panel-skip-700.webp 700w, /images/panel-skip-940.webp 940w, /images/panel-skip-1050.webp 1050w, /images/panel-skip-1410.webp 1410w"
            sizes={PANEL_SIZES}
            width={1410}
            height={1701}
            fetchPriority="high"
            alt="The in-game panel for a body armour, Grim Shell: Skip, fire resistance below the cap. Full DPS down 14.9 percent, life up 318, EHP down 8.4 percent. It matches 1 of the guide's 3 stats, and warns that fire resistance drops below the cap, from 75 to 61 percent, and that Ice Shot needs 6 linked sockets where this item has 4."
          />
        </figure>
      </div>

      <section className={styles.check} aria-labelledby="check">
        <h2 id="check">Item check</h2>
        <div>
          <h3>Checked against your guide.</h3>
          <p>
            Which of the guide&apos;s stats the item has, which it&apos;s missing, and what you can add
            at the crafting bench.
          </p>
        </div>
        <div>
          <h3>Your numbers.</h3>
          <p>Your DPS, life and EHP before and after you equip the item.</p>
        </div>
        <div>
          <h3>Warnings before you equip.</h3>
          <p>
            A resistance falling below the most you can have, or, in Path of Exile 1, too few sockets
            or links for the gems you have in that slot.
          </p>
        </div>
      </section>

      {TOOLS.map((tool, i) => (
        <section
          key={tool.id}
          className={i % 2 ? `${styles.tool} ${styles.flip}` : styles.tool}
          aria-labelledby={tool.id}
        >
          <div className={styles.head}>
            <h2 id={tool.id}>{tool.title}</h2>
            <p className={styles.summary}>{tool.summary}</p>
          </div>
          <figure className={styles.shot}>
            <picture>
              <source
                media={PHONE}
                srcSet={srcset(`${tool.picture.file}-phone`, tool.picture.phone.widths)}
                sizes={PHONE_SIZES}
                width={tool.picture.phone.width}
                height={tool.picture.phone.height}
              />
              <img
                src={`/images/features/${tool.picture.file}-960.webp`}
                srcSet={srcset(tool.picture.file, SHOT_WIDTHS)}
                sizes={SHOT_SIZES}
                width={tool.picture.width}
                height={tool.picture.height}
                alt={tool.picture.alt}
                loading="lazy"
                decoding="async"
              />
            </picture>
            {tool.picture.caption && <figcaption>{tool.picture.caption}</figcaption>}
          </figure>
          <ul className={styles.points}>
            {tool.points.map(([bold, text]) => (
              <li key={bold}>
                <b>{bold}</b> {text}
              </li>
            ))}
          </ul>
        </section>
      ))}

      <div className={styles.end}>
        <p>
          Path of Exile 1 and 2 · Windows and Linux ·{" "}
          <span className={styles.nowrap}>Free and open source</span>
        </p>
        <div className={styles.actions}>
          <Link href="/download/" prefetch={false} className={styles.button}>
            <DownloadIcon />
            Download
          </Link>
          <a className={styles.more} href={FEATURES_DOC}>
            Every feature in detail
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 8h10" />
              <path d="M9 4l4 4-4 4" />
            </svg>
          </a>
        </div>
      </div>
    </main>
  );
}
