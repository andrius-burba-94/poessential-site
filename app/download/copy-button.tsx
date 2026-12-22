"use client";

import { useEffect, useRef, useState } from "react";
import { useScripts } from "../use-scripts";
import styles from "./page.module.css";

// Copies a checksum. The button stays hidden until JavaScript runs and the clipboard is available,
// so without either there is no dead button; the checksum is always on the page to select.
export function CopyButton({ text, label }: { text: string; label: string }) {
  const canCopy = useScripts() && Boolean(navigator.clipboard);
  const [result, setResult] = useState<"copied" | "refused" | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copy() {
    window.clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(text);
      setResult("copied");
      timer.current = window.setTimeout(() => setResult(null), 2000);
    } catch {
      setResult("refused"); // The checksum is still there to select by hand.
    }
  }

  return (
    <>
      <button type="button" className={styles.copy} hidden={!canCopy} onClick={copy}>
        {result === "copied" ? "Copied" : "Copy"}
        <span className="unseen"> {label}</span>
      </button>
      <span role="status" className={result === "refused" ? styles.refused : "unseen"}>
        {result === "copied" && `${label} copied`}
        {result === "refused" && "Couldn't copy. Select the text instead."}
      </span>
    </>
  );
}
