"use client";

import { useEffect, useReducer, useRef } from "react";
import { ArrowIcon } from "./icons";
import { picture, srcset } from "./pictures";
import { useScripts } from "./use-scripts";
import styles from "./page.module.css";

// The home page's picture and the row of tools under it. The picture moves on by itself, one tool
// at a time, until someone picks a tool or presses Pause; it also waits while the pointer or the
// keyboard is on it, and never moves when the system asks for reduced motion. The gold line on the
// chosen tool is the clock: its CSS animation running out is what moves the picture on.
//
// --panel-h in page.module.css is the picture's height. The Keep panel is 0.6764 of it wide, the
// Skip panel 0.6038 and the other pictures at most 1.0773: the sizes below repeat those rules, so
// change them together.
const STACK = "(max-width: 900px), (max-width: 1279px) and (max-aspect-ratio: 1/1)";
const PHONE = "(max-width: 700px)";
const PHONE_SIZES = "calc(100vw - 40px)";
const PHONE_WIDTHS = [480, 720, 1080, 1290];
const PANEL_WIDTHS = [470, 700, 940, 1050, 1410];
const sizes = (share: number) => {
  const of = (length: string) => `calc(${share} * ${length})`;
  const stacked = `min(${of("max(min(100vh - 228px, 780px), min(70vw, 600px))")}, ${of("85vw")})`;
  return [
    ...STACK.split(", ").map((query) => `${query} ${stacked}`),
    of("clamp(282px, min(100vh - 228px, 66vw - 350px), 780px)"),
  ].join(", ");
};

// Each alt text says only what the phone's version of the picture shows too.
const TOOLS = [
  { id: "check", title: "Item check", text: "Keep, Maybe or Skip, and why." },
  {
    id: "tree", title: "Passive tree", text: "Your tree beside the guide's. (Sample tree.)",
    file: "features/passive-tree-home", width: 1636, height: 1624, widths: [480, 731, 1100, 1636],
    phone: { file: "features/passive-tree-home-phone", width: 1636, height: 1080 },
    alt: "The passive tree, with sample data: Master of Life, a passive the guide has. Taking it adds 0.7 percent Effective HP and 10 life.",
  },
  {
    id: "gap", title: "Guide gap", text: "Why you're weaker than the guide, and what to fix first.",
    file: "features/guide-gap-crop", width: 2280, height: 1737, widths: [480, 731, 1100, 1462, 1875],
    phone: { file: "features/guide-gap-phone", width: 1812, height: 2376 },
    alt: "Guide gap, with sample data: matching the guide's off hand would more than double your damage.",
  },
  {
    id: "patch", title: "Patch impact", text: "What a game update changed for your build.",
    file: "features/patch-impact-crop", width: 2280, height: 1530, widths: [480, 731, 1100, 1462, 1875],
    phone: { file: "features/patch-impact-phone", width: 1812, height: 1200 },
    alt: "Patch impact, with sample data: the update's change to Poisonburst Arrow raised your damage.",
  },
  {
    id: "filter", title: "Loot filter", text: "Highlights your build's bases and uniques.",
    file: "features/loot-filter-crop", width: 1875, height: 1476, widths: [480, 731, 1100, 1462, 1875],
    phone: { file: "features/loot-filter-home-phone", width: 1452, height: 992 },
    alt: "The loot filter's preview, with sample data: drops on the ground, with your build's uniques and bases outlined.",
  },
] as const;

interface State {
  /** The chosen tool. */
  tool: number;
  /** The tool in the picture: the last chosen one whose picture has arrived. */
  shown: number;
  /** Tools whose picture may load; the rest are not downloaded. */
  wanted: readonly number[];
  arrived: readonly number[];
  playing: boolean;
}
type Action =
  | { type: "choose"; tool: number; byHand: boolean }
  | { type: "want" | "arrived"; tool: number }
  | { type: "toggle" };

const add = (list: readonly number[], n: number) => (list.includes(n) ? list : [...list, n]);

function reduce(state: State, action: Action): State {
  switch (action.type) {
    case "toggle":
      return { ...state, playing: !state.playing };
    case "want":
      return { ...state, wanted: add(state.wanted, action.tool) };
    case "arrived": {
      const arrived = add(state.arrived, action.tool);
      return { ...state, arrived, shown: action.tool === state.tool ? action.tool : state.shown };
    }
    case "choose":
      return {
        ...state,
        tool: action.tool,
        wanted: add(state.wanted, action.tool),
        shown: state.arrived.includes(action.tool) ? action.tool : state.shown,
        playing: state.playing && !action.byHand,
      };
  }
}

interface Props {
  /** The headline and the sentence under it. */
  children: React.ReactNode;
  /** The rest of the words and the buttons: beside the picture, or on a phone after it. */
  actions: React.ReactNode;
}

export function Showcase({ children, actions }: Props) {
  const scripts = useScripts();
  const [{ tool, shown, wanted, playing }, dispatch] = useReducer(reduce, {
    tool: 0, shown: 0, wanted: [0], arrived: [0], playing: true,
  });
  const list = useRef<HTMLDivElement>(null);
  const next = (tool + 1) % TOOLS.length;
  // The clock starts only once the chosen tool's picture is there, so a slow one is not skipped.
  const running = playing && scripts && shown === tool;

  // The next picture is fetched halfway, so it is there when its turn comes.
  useEffect(() => {
    if (!running || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => dispatch({ type: "want", tool: next }), 4000);
    return () => clearTimeout(timer);
  }, [next, running]);

  // On a phone the names are one line that scrolls sideways: keep the chosen one in view.
  useEffect(() => {
    const strip = list.current;
    const name = strip?.children[tool] as HTMLElement | undefined;
    if (!strip || !name || strip.scrollWidth <= strip.clientWidth) return;
    strip.scrollTo({ left: name.offsetLeft - strip.offsetLeft - 16 });
  }, [tool]);

  function keyDown(event: React.KeyboardEvent) {
    // Alt+Left is the browser's Back.
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const last = TOOLS.length - 1;
    const to = { ArrowRight: next, ArrowLeft: tool === 0 ? last : tool - 1, Home: 0, End: last }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    dispatch({ type: "choose", tool: to, byHand: true });
    (list.current?.children[to] as HTMLElement | undefined)?.focus();
  }

  return (
    <main className={styles.home}>
      <div className={styles.hero}>
        <div className={styles.lead}>
          {children}
          {/* In the page twice, shown once: the keyboard then follows what is on screen. */}
          <div className={styles.beside}>{actions}</div>
        </div>
        <div className={styles.stage}>
          {TOOLS.map((t, i) => (
            <div
              key={t.id}
              id={`picture-${t.id}`}
              role="tabpanel"
              aria-labelledby={`name-${t.id}`}
              className={`${styles.view} ${styles[t.id]}`}
              data-shown={shown === i || undefined}
              // Not displayed, so its lazy picture is not downloaded.
              hidden={!wanted.includes(i)}
            >
              {!("file" in t) ? (
                <>
                  <picture>
                    <source
                      media={PHONE}
                      srcSet={srcset("panel-keep-phone", PHONE_WIDTHS)}
                      sizes={PHONE_SIZES}
                      width={1440}
                      height={990}
                    />
                    <img
                      className={styles.keep}
                      src={picture("panel-keep-940")}
                      srcSet={srcset("panel-keep", PANEL_WIDTHS)}
                      sizes={sizes(0.6764)}
                      width={1440}
                      height={2130}
                      alt="The in-game panel, with sample data, for an amulet: Keep, 2 of 4 guide stats, with full DPS up 5.8 percent, life up 68 and EHP up 3.1 percent."
                      fetchPriority="high"
                      decoding="async"
                    />
                  </picture>
                  <img
                    className={styles.skip}
                    src={picture("panel-skip-940")}
                    srcSet={srcset("panel-skip", PANEL_WIDTHS)}
                    sizes={sizes(0.6038)}
                    width={1440}
                    height={1908}
                    alt="Another, for gloves: Skip, only 1 of 3 guide stats, and fire resistance drops to 61 percent."
                    loading="lazy"
                    decoding="async"
                  />
                </>
              ) : (
                <picture>
                  <source
                    media={PHONE}
                    srcSet={srcset(t.phone.file, PHONE_WIDTHS)}
                    sizes={PHONE_SIZES}
                    width={t.phone.width}
                    height={t.phone.height}
                  />
                  <img
                    src={picture(`${t.file}-1100`)}
                    srcSet={srcset(t.file, t.widths)}
                    sizes={sizes(1.0773)}
                    width={t.width}
                    height={t.height}
                    alt={t.alt}
                    loading="lazy"
                    onLoad={() => dispatch({ type: "arrived", tool: i })}
                    onError={() => dispatch({ type: "arrived", tool: i })}
                  />
                </picture>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className={styles.row}>
        {/* tabIndex: Firefox would otherwise stop at the line itself when it scrolls on a phone. */}
        <div
          ref={list}
          role="tablist"
          aria-label="Tools"
          tabIndex={-1}
          className={styles.tools}
          onKeyDown={keyDown}
        >
          {TOOLS.map((t, i) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`tool-${t.id}`}
              aria-controls={`picture-${t.id}`}
              aria-selected={tool === i}
              tabIndex={tool === i ? 0 : -1}
              disabled={!scripts}
              onClick={() => dispatch({ type: "choose", tool: i, byHand: true })}
            >
              <b id={`name-${t.id}`}>{t.title}</b>
              <span>{t.text}</span>
              {tool === i && (
                <i
                  className={running ? styles.clock : styles.mark}
                  onAnimationEnd={() => dispatch({ type: "choose", tool: next, byHand: false })}
                />
              )}
            </button>
          ))}
        </div>
        <button
          type="button"
          className={styles.pause}
          hidden={!scripts}
          onClick={() => dispatch({ type: "toggle" })}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" fill="currentColor">
            {playing ? <path d="M3 2h3v10H3zM8 2h3v10H8z" /> : <path d="M3.5 1.5v11l9-5.5z" />}
          </svg>
          <span>
            {playing ? "Pause" : "Play"}
            <span className="unseen"> the pictures</span>
          </span>
        </button>
        <p className={styles.about}>{TOOLS[tool].text}</p>
        <div className={styles.after}>{actions}</div>
        {/* Once someone has chosen a tool, straight to it. */}
        <a href={playing || tool === 0 ? "/features/" : `/features/#${TOOLS[tool].id}`} className={styles.more}>
          See how they work
          <ArrowIcon />
        </a>
      </div>
    </main>
  );
}
