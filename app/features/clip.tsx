"use client";

import { useRef, useState } from "react";
import { picture, srcset } from "../pictures";
import styles from "./page.module.css";

const FILE = "/media/check.mp4";

// The clip of the item check (design/clip) with its caption. Only its still loads until someone
// presses it; without scripts the link opens the film itself. While it plays, the browser's own
// controls stay away, because they would cover the clip's words; pausing it brings them.
export function Clip() {
  const [state, setState] = useState<"still" | "playing" | "paused" | "ended">("still");
  const [poster, setPoster] = useState<string>();
  const still = useRef<HTMLImageElement>(null);
  const film = useRef<HTMLVideoElement>(null);

  function start(event: React.MouseEvent) {
    // A new tab or window, if that is what was asked for.
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setPoster(still.current?.currentSrc);
    setState("playing");
  }

  return (
    <>
      {state === "still" ? (
        <a className={styles.still} href={FILE} onClick={start}>
          <img
            ref={still}
            className={styles.film}
            src={picture("clip-960")}
            srcSet={srcset("clip", [480, 731, 960, 1080, 1462, 1920])}
            sizes="(max-width: 900px) calc(100vw - 40px), min(50.75vw, 906px)"
            width={1920}
            height={1080}
            alt="The in-game panel beside an amulet in a mock-up of the inventory: Keep, 2 of 4 guide stats, with full DPS up 5.8 percent."
            fetchPriority="high"
          />
          <span className={styles.play}>
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">
              <path d="M4 2v12l10-6z" />
            </svg>
            <span>
              Play<span className={styles.length}> the 15-second clip</span>
            </span>
          </span>
        </a>
      ) : (
        <video
          ref={film}
          className={styles.film}
          src={FILE}
          poster={poster}
          width={1920}
          height={1080}
          aria-label="The clip"
          aria-describedby="clip-words"
          controls={state === "paused"}
          autoPlay
          muted
          playsInline
          onPlay={() => setState("playing")}
          onPause={(event) => setState(event.currentTarget.ended ? "ended" : "paused")}
          onEnded={() => setState("ended")}
          onError={() => setState("still")}
        />
      )}
      <p id="clip-words" className="unseen">
        What the clip shows, without sound: the pointer rests on a sample amulet, Ctrl+D is pressed, and
        the panel answers Keep, with 2 of 4 guide stats and 5.8 percent more full DPS. The same for a
        pair of gloves: Skip, with only 1 of 3 guide stats, and fire resistance drops to 61 percent.
      </p>
      <figcaption>
        <span>
          The app&apos;s real panel in a mock-up of the inventory, not the game. All pictures on this
          page show sample data.
        </span>
        {/* Keeps its place while the still shows, so the page stays put when the clip starts. */}
        <button
          type="button"
          className={state === "still" ? styles.waiting : undefined}
          ref={(button) => {
            // The link that was pressed is gone, so the keyboard goes on from here.
            if (state !== "still" && document.activeElement === document.body) button?.focus();
          }}
          onClick={() => (state === "playing" ? film.current?.pause() : film.current?.play())}
        >
          {{ still: "Pause", playing: "Pause", paused: "Play", ended: "Play again" }[state]}
          <span className="unseen"> the clip</span>
        </button>
      </figcaption>
    </>
  );
}
