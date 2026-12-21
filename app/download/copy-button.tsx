"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import styles from "./page.module.css";

const noSubscription = () => () => {};

// Copies a checksum. The button stays hidden until JavaScript runs and the clipboard is available,
// so without either there is no dead button; the checksum is always on the page to select.
export function CopyButton({ text, label }: { text: string; label: string }) {
  const canCopy = useSyncExternalStore(
    noSubscription,
    () => Boolean(navigator.clipboard),
    () => false,
  );
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      return; // The browser refused; the checksum is still there to select by hand.
    }
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <>
      <button type="button" className={styles.copy} hidden={!canCopy} onClick={copy}>
        {copied ? "Copied" : "Copy"}
        <span className={styles.visuallyHidden}> {label}</span>
      </button>
      <span role="status" className={styles.visuallyHidden}>
        {copied ? `${label} copied` : ""}
      </span>
    </>
  );
}
