"use client";

import { useRef, useState } from "react";
import styles from "./page.module.css";

interface Props {
  /** The picture of the whole window. */
  file: string;
  width: number;
  height: number;
  title: string;
  /** The picture on the page. */
  children: React.ReactNode;
}

// A picture that opens larger, over the page. Without scripts, or in a new tab, it is a link to the
// larger picture.
export function Enlarge({ file, width, height, title, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [wanted, setWanted] = useState(false);

  function open(event: React.MouseEvent) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setWanted(true);
    dialog.current?.showModal();
  }

  return (
    <>
      <a href={file} className={styles.enlarge} onClick={open}>
        {children}
        <span className={styles.enlargeLabel}>
          Enlarge<span className="unseen"> the picture: {title}</span>
        </span>
      </a>
      {/* A press outside the picture closes it too; Esc does so by itself. */}
      <dialog
        ref={dialog}
        className={styles.larger}
        aria-label={title}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        <button type="button" onClick={() => dialog.current?.close()}>
          Close
        </button>
        {wanted && <img src={file} width={width} height={height} alt={`${title}, the whole window`} />}
      </dialog>
    </>
  );
}
