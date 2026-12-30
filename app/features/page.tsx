import type { Metadata } from "next";
import { pageMetadata } from "../../lib/page-metadata";
import { ArrowIcon } from "../icons";
import { picture, srcset } from "../pictures";
import { Clip } from "./clip";
import { Enlarge } from "./enlarge";
import styles from "./page.module.css";

export const metadata: Metadata = pageMetadata(
  "PoEssential features for Path of Exile 1 and 2",
  "What PoEssential does, for Path of Exile 1 and 2: the item check against your guide, the price check, your guide at a glance, item targets, the passive tree, guide gap, patch impact and the loot filter.",
  "/features/",
);

const FEATURES_DOC = "https://github.com/andrius-burba-94/PoEssential/blob/main/docs/features.md";

// Tool pictures: the whole column up to 1100px (92vw); wider, 7/12 of the column after the gap, at
// most 906px. Below 1600px wide they show one part of the window, so its writing stays readable,
// except from 1019 to 1100px, where the column is wide enough for the whole; up to 520px, a tighter
// part across the column. Pressing one opens the whole window over the page.
const PHONE = "(max-width: 520px)";
const PHONE_SIZES = "calc(100vw - 40px)";
const PART = "(max-width: 1018px), (min-width: 1101px) and (max-width: 1599px)";
const SHOT_SIZES = "(max-width: 1100px) 92vw, min(50.75vw, 906px)";
const WIDE_SIZES = "min(92vw, 1640px)";
const WINDOW_WIDTHS = [960, 1280, 1600, 2048];
const PART_WIDTHS = [480, 731, 1100, 1462, 1875];
const LARGEST = 2048;

interface Shape {
  width: number;
  height: number;
}

interface Tool {
  id: string;
  title: string;
  /** Its name in the row of links, when shorter. */
  link?: string;
  summary: string;
  points: [string, string][];
  /** The picture's file name, and the shapes of its three versions. */
  file: string;
  window: Shape;
  /** Patch impact, which goes across the page: its only version for a computer. */
  part: Shape;
  phone: Shape & { widths: number[] };
  /** One text for all three versions, so it says only what each of them shows. */
  alt: string;
  caption?: string;
}

const TOOLS: Tool[] = [
  {
    id: "patch",
    title: "Patch impact",
    summary: "What the latest Path of Exile update changed for your build.",
    points: [
      ["Before and after.", "Your build (or the guide's) is calculated before and after the update."],
      ["Which change did what.", "Your build is calculated again without each change it uses (a skill, an item base, a unique, a passive), one at a time, to show what that change did to your DPS, life and EHP."],
      ["A desktop notification.", "When an update changes your numbers, PoEssential says so once, after you leave the game."],
    ],
    file: "patch-impact",
    window: { width: 3192, height: 1872 },
    part: { width: 3520, height: 1992 },
    phone: { width: 1812, height: 1200, widths: [480, 720, 1080, 1290, 1812] },
    alt: "Patch impact: the update's change to Poisonburst Arrow raised your damage.",
  },
  {
    id: "glance",
    title: "Your guide at a glance",
    link: "Your guide",
    summary:
      "The guide's gear, weapon sets, flasks, jewels and gems on one screen, laid out like your inventory. In Path of Exile 2 also charms, and the author's notes from Maxroll and Mobalytics guides.",
    points: [
      ["The right stage for your level.", "Many guides have stages, from early levelling to endgame. Click “Match my character's level” and PoEssential picks yours."],
      ["Guides stay up to date.", "Guides added from a link pick up the author's changes every few hours. For Maxroll and Mobalytics guides, click “Check for updates”. Your own edits stay."],
      ["More than one character.", "Add your main, an alt and a friend's build, and switch between them."],
    ],
    file: "main-window",
    window: { width: 2952, height: 2403 },
    part: { width: 2022, height: 1719 },
    phone: { width: 1616, height: 2280, widths: [480, 720, 1080, 1290, 1616] },
    alt: "The guide's gear for its Early maps stage, laid out like an inventory. The bow, helmet and gloves show how many stats the guide wants.",
  },
  {
    id: "targets",
    title: "Item targets",
    summary: "Pick a slot and decide what counts as a good item there.",
    points: [
      ["Your rules, per slot.", "Must-have and nice-to-have stats, the base, or a specific unique."],
      ["Shop for it on the trade site.", "Click “Change” to pick the stats and bases, then “Open the trade site”. PoEssential only opens the page; buying is up to you."],
      ["Choose how strict the check is.", "Decide how close to the guide a roll has to be: as good as the guide's or better, or up to one or two tiers lower."],
    ],
    file: "item-targets",
    window: { width: 2562, height: 1761 },
    part: { width: 1902, height: 1470 },
    phone: { width: 2072, height: 952, widths: [480, 720, 1080, 1290, 2072] },
    alt: "Item targets for a bow: the stats that count, with the lowest roll for each, such as 155 percent Increased Physical Damage.",
  },
  {
    id: "tree",
    title: "Passive tree",
    summary: "Your tree and the guide's, side by side.",
    points: [
      ["Try passives.", "Click passives to try changes and see what they do to your DPS, life and defences. Nothing is saved to your build."],
      ["Levelling path.", "With a Maxroll guide for Path of Exile 2, step through the passives in the order the guide takes them, on its tree or over yours."],
      ["Ready for Path of Exile 2 1.0.", "The 1.0 passive tree and the new Duelist and Shadow classes."],
    ],
    file: "passive-tree",
    window: { width: 3366, height: 1668 },
    part: { width: 1920, height: 1976 },
    phone: { width: 1432, height: 1196, widths: [480, 720, 1080, 1290, 1432] },
    alt: "The pointer is on Master of Cold Damage, a passive the guide has. Taking it adds 1.2 percent DPS, 0.7 percent Effective HP and 10 life; with the 2 passives on the way, 2.4 percent DPS and 2 percent Effective HP.",
    caption: "A made-up sample tree. The app shows your game's real passive tree.",
  },
  {
    id: "gap",
    title: "Guide gap",
    summary: "Why your character is weaker than the guide, and what to fix first.",
    points: [
      ["Tested one by one.", "Path of Building tries each piece of the guide on your character, one at a time, and ranks them by damage or by defence."],
      ["Missing mods and gems.", "See what each piece would add, and which missing mods or gems matter most."],
      ["From a gear line.", "Track it in game, search the trade site or edit that slot's rule."],
    ],
    file: "guide-gap",
    window: { width: 3192, height: 2004 },
    part: { width: 2280, height: 1737 },
    phone: { width: 1812, height: 2376, widths: [480, 720, 1080, 1290, 1812] },
    alt: "Guide gap: matching the guide's off hand would more than double your damage.",
  },
  {
    id: "filter",
    title: "Loot filter",
    summary: "Makes your build's bases and uniques stand out, on top of NeverSink's filter (included) or the one you already use.",
    points: [
      ["See it before you create it.", "How your build's items will look when they drop, and which common drops your main filter shows and hides."],
      ["Pick how they look.", "Choose whether white, blue, rare and unique items light up, and give each its own colours, label size, beam, minimap icon and sound."],
      ["Less clutter while levelling.", "Choose when white and blue items on your build's bases light up."],
    ],
    file: "loot-filter",
    window: { width: 2952, height: 2637 },
    part: { width: 1988, height: 1624 },
    phone: { width: 1300, height: 1624, widths: [480, 720, 1080, 1300] },
    alt: "The loot filter's picture of your build's items as they will drop: uniques and rares on the build's bases with a beam and an outlined label.",
  },
];

// The app's four answers, on sample items.
const ANSWERS = [
  ["keep", "Keep", "Good for your build.", "The panel for an amulet: Keep, 2 of 4 guide stats, with full DPS up 5.8 percent."],
  ["craft", "Craft", "Nearly there: the crafting bench can add what's missing. Path of Exile 1 only.", "The same amulet in Path of Exile 1, for a guide that must have mana: Craft Mana to match the guide."],
  ["maybe", "Maybe", "Usable, but not a clear upgrade.", "The panel for a ring: Maybe, 2 of 4 guide stats, with full DPS up 1.2 percent and life down 12."],
  ["skip", "Skip", "Not worth keeping.", "The panel for gloves: Skip, only 1 of 3 guide stats, and fire resistance drops to 61 percent."],
] as const;

// The price check, on sample items: the picture and its height, the phone's version and its height, and
// the words. Each alt text says only what both versions show.
const PRICES = [
  ["price/stats", 1482, "price/stats-phone", 1268, "Rare and magic gear.", "Its best stats are ticked to start with. Change them if you like, then click Search.", "The price check for a ring: life, cast speed and fire resistance are ticked, each with its tier and a minimum to search for."],
  ["price/listings", 1443, "price/listings-phone", 1083, "The ten cheapest listings.", "From the official trade site, for the stats you ticked. For a unique they come up straight away.", "The ring's ten cheapest listings: asking prices from 5 exalted to 1 divine, each with its value in exalted and when it was listed."],
  ["price-exchange", 1458, "price/exchange-phone", 1026, "Currency, essences and more.", "Items sold on the Currency Exchange show their average price in the last hour with trades, and how it moved over seven days.", "A price from the exchange: 0.99 exalted on average, up 83 percent over 7 days, with a graph."],
] as const;

function Shot({ tool }: { tool: Tool }) {
  const phone = (
    <source
      media={PHONE}
      srcSet={srcset(`features/${tool.file}-phone`, tool.phone.widths)}
      sizes={PHONE_SIZES}
      width={tool.phone.width}
      height={tool.phone.height}
    />
  );
  if (tool.id === "patch") {
    return (
      <figure className={styles.shot}>
        <picture>
          {phone}
          <img
            src={picture("features/patch-impact-wide-1100")}
            srcSet={srcset("features/patch-impact-wide", [...PART_WIDTHS, 2640, 3520])}
            sizes={WIDE_SIZES}
            width={tool.part.width}
            height={tool.part.height}
            alt={tool.alt}
            loading="lazy"
            decoding="async"
          />
        </picture>
      </figure>
    );
  }
  return (
    <figure className={styles.shot}>
      <Enlarge
        file={picture(`features/${tool.file}-${LARGEST}`)}
        width={LARGEST}
        height={Math.round((LARGEST * tool.window.height) / tool.window.width)}
        title={tool.title}
      >
        <picture>
          {phone}
          <source
            media={PART}
            srcSet={srcset(`features/${tool.file}-crop`, PART_WIDTHS)}
            sizes={SHOT_SIZES}
            width={tool.part.width}
            height={tool.part.height}
          />
          <img
            src={picture(`features/${tool.file}-960`)}
            srcSet={srcset(`features/${tool.file}`, WINDOW_WIDTHS)}
            sizes={SHOT_SIZES}
            width={tool.window.width}
            height={tool.window.height}
            alt={tool.alt}
            loading="lazy"
            decoding="async"
          />
        </picture>
      </Enlarge>
      {tool.caption && <figcaption>{tool.caption}</figcaption>}
    </figure>
  );
}

export default function Features() {
  return (
    <main className={styles.page} data-long>
      <div className={styles.hero}>
        <div className={styles.lead}>
          <h1 className={`display ${styles.headline}`}>Drops, passives, patches.</h1>
          <p className={`intro ${styles.sentence}`}>
            See what a drop, a passive or a patch does to your build, in{" "}
            <span className={styles.nowrap}>Path of Exile 1 and 2.</span>
          </p>
          <a href="/download/" className={`${styles.button} ${styles.top}`}>
            Go to downloads
            <ArrowIcon />
          </a>
          <section className={styles.how} aria-labelledby="how">
            <h2 className={styles.label} id="how">
              How it works
            </h2>
            <ol className={styles.steps}>
              <li>
                <span>
                  <b>Add your guide.</b> Paste a link to its build (pobb.in, poe.ninja, Maxroll) or its
                  Path of Building code. In Path of Exile 2, a link to a Maxroll or Mobalytics guide
                  works too, and so does the game&apos;s own Build Planner.
                </span>
              </li>
              <li>
                <span>
                  <b>Add your character.</b> From Path of Building, the program that works out a
                  build&apos;s numbers. It&apos;s optional: without it, the numbers are for the
                  guide&apos;s build, not yours.
                </span>
              </li>
              <li>
                <span>
                  <b>In game, hover an item in your inventory and press Ctrl+D.</b> You get an answer and the reason:
                  Keep, Maybe or Skip, and in Path of Exile 1 also Craft. Ctrl+G shows what it
                  sells for.
                </span>
              </li>
            </ol>
            <p className={styles.noGuide}>
              <b>No guide?</b> Your character is enough: you see what an item does to its numbers. You
              can also list the stats you want for each slot.
            </p>
          </section>
        </div>
        <figure className={styles.clip}>
          <Clip />
        </figure>
        {/* In the page twice, shown once: the keyboard then follows what is on screen. */}
        <a href="/download/" className={`${styles.button} ${styles.topPhone}`}>
          Go to downloads
          <ArrowIcon />
        </a>
      </div>

      {/* tabIndex: Firefox would otherwise stop at the line itself when it scrolls on a phone. */}
      <nav className={styles.jump} aria-label="On this page" tabIndex={-1}>
        <a href="#check">Item check</a>
        <a href="#price">Price check</a>
        {TOOLS.map(({ id, title, link }) => (
          <a key={id} href={`#${id}`}>
            {link ?? title}
          </a>
        ))}
      </nav>

      <section className={styles.check} aria-labelledby="check">
        <div className={styles.checkHead}>
          <h2 id="check">Item check</h2>
          <p className={styles.summary}>One hotkey, one answer, and the reason.</p>
        </div>
        <ul className={styles.answers}>
          {ANSWERS.map(([id, name, meaning, alt]) => (
            <li key={id}>
              <picture>
                <source
                  media="(max-width: 700px)"
                  srcSet={srcset(`answers/${id}-phone`, [480, 720, 1080, 1290])}
                  sizes={PHONE_SIZES}
                  width={1440}
                  height={599}
                />
                <img
                  src={picture(`answers/${id}-700`)}
                  srcSet={srcset(`answers/${id}`, [470, 700, 940, 1410])}
                  sizes="(max-width: 1300px) 44.5vw, min(26vw, 470px)"
                  width={1440}
                  height={807}
                  alt={alt}
                  loading="lazy"
                  decoding="async"
                />
              </picture>
              <p>
                <b className={styles[id]}>{name}</b> {meaning}
              </p>
            </li>
          ))}
        </ul>
        <div>
          <h3>Checked against your guide.</h3>
          <p>
            Which of the guide&apos;s stats the item has, which it&apos;s missing and, in Path of
            Exile 1, what you can add at the crafting bench.
          </p>
        </div>
        <div>
          <h3>Your numbers.</h3>
          <p>Your DPS, life and EHP before and after you equip the item.</p>
        </div>
        <div>
          <h3>Warnings before you equip.</h3>
          <p>
            If a resistance would drop below its cap, or you&apos;d have too little Strength, Dexterity
            or Intelligence for your gear or gems. In Path of Exile 1, also if it has too few sockets
            or links.
          </p>
        </div>
      </section>

      <section className={`${styles.tool} ${styles.wide}`} aria-labelledby="price">
        <div className={styles.head}>
          <h2 id="price">Price check</h2>
          <p className={styles.summary}>Hover an item and press Ctrl+G to see what it sells for.</p>
        </div>
        <div className={styles.prices}>
          <ul>
            {PRICES.map(([file, height, phone, phoneHeight, name, text, alt]) => (
              <li key={file}>
                <div>
                  <picture>
                    <source
                      media="(max-width: 700px)"
                      srcSet={srcset(phone, [480, 720, 1080, 1290])}
                      sizes={PHONE_SIZES}
                      width={1440}
                      height={phoneHeight}
                    />
                    <img
                      src={picture(`${file}-700`)}
                      srcSet={srcset(file, [470, 700, 940, 1050, 1410])}
                      sizes="(max-width: 1100px) 44.5vw, min(30vw, 516px)"
                      width={1440}
                      height={height}
                      alt={alt}
                      loading="lazy"
                      decoding="async"
                    />
                  </picture>
                </div>
                <p>
                  <b>{name}</b> {text}
                </p>
              </li>
            ))}
          </ul>
          <p>
            The prices are examples, shown as in Path of Exile 2. In Path of Exile 1, other currencies
            are converted to chaos instead of exalted.
          </p>
        </div>
        <ul className={styles.points}>
          <li>
            <b>Asking prices, not sales.</b> Listings show what sellers ask, and the panel says so.
          </li>
          <li>
            <b>Bases to craft on.</b> Price a rare or magic item for its base alone, at its item level
            or higher.
          </li>
          <li>
            <b>You can switch live search off.</b> It uses trade site addresses that Grinding Gear
            Games doesn&apos;t document for apps. <a href="/download/#allowed">Is it allowed?</a>
          </li>
        </ul>
      </section>

      {TOOLS.map((tool, i) => (
        <section
          key={tool.id}
          className={`${styles.tool} ${i === 0 ? styles.wide : i % 2 ? styles.flip : ""}`}
          aria-labelledby={tool.id}
        >
          <div className={styles.head}>
            <h2 id={tool.id}>{tool.title}</h2>
            <p className={styles.summary}>{tool.summary}</p>
          </div>
          <Shot tool={tool} />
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
        <a href="/download/" className={styles.button}>
          Go to downloads
          <ArrowIcon />
        </a>
        <a className={styles.more} href={FEATURES_DOC}>
          Full feature list on GitHub
          <ArrowIcon />
        </a>
      </div>
    </main>
  );
}
