"use client";

import { useState } from "react";
import { SITE } from "../lib/page-metadata";
import { ShareIcon } from "./icons";

const NOTES = {
  before: "Or open poessential.com on your Windows or Linux PC.",
  shared: "Sent? Open the link on your PC to download.",
  copied: "Link copied. Paste it in a message to yourself.",
  refused: "Couldn't share it. The address is poessential.com",
};

// Phones only: the app runs on a computer, so the main button there sends the link to one. It opens
// the phone's own share menu, or copies the link; without scripts it opens an empty email with the
// link in it. The site itself sends nothing.
export function SendLink({ className, noteClass }: { className: string; noteClass: string }) {
  const [note, setNote] = useState<keyof typeof NOTES>("before");
  const url = `${SITE}/`;

  async function send(event: React.MouseEvent) {
    event.preventDefault();
    try {
      if (navigator.share) {
        await navigator.share({ title: "PoEssential", url });
        setNote("shared");
        return;
      }
    } catch (error) {
      // The visitor closed the menu: nothing to say. Anything else, such as a browser inside
      // another app that refuses to share, falls through to copying.
      if ((error as Error).name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setNote("copied");
    } catch {
      setNote("refused");
    }
  }

  return (
    <>
      <a
        className={className}
        href={`mailto:?subject=PoEssential&body=${encodeURIComponent(url)}`}
        onClick={send}
      >
        <ShareIcon />
        Send the link to my PC
      </a>
      <p className={noteClass} role="status">
        {NOTES[note]}
      </p>
    </>
  );
}
