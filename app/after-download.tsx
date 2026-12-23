"use client";

import { useEffect, useRef, useState } from "react";

// A line of small print that says what comes next once a download has been pressed, because the page
// itself does not change when one starts. Until then it holds its children.
export function AfterDownload({ children }: { children?: React.ReactNode }) {
  const [system, setSystem] = useState<"windows" | "linux" | null>(null);
  const line = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const pressed = (event: MouseEvent) => {
      const href = (event.target as Element).closest("a")?.getAttribute("href") ?? "";
      if (href.endsWith(".exe")) setSystem("windows");
      if (href.endsWith(".AppImage")) setSystem("linux");
    };
    document.addEventListener("click", pressed);
    return () => document.removeEventListener("click", pressed);
  }, []);
  // On a short phone screen the line can be just below the edge. Does nothing when it is in view.
  useEffect(() => {
    if (system) line.current?.scrollIntoView({ block: "nearest" });
  }, [system]);

  return (
    <span role="status" ref={line}>
      {system === "windows" && (
        <>
          <b>If Windows warns you, click More info, then Run anyway.</b>{" "}
          <a href="/download/#install-windows">All the steps</a>
        </>
      )}
      {system === "linux" && (
        <>
          <b>Next: allow the file to run.</b> <a href="/download/#install-linux">All the steps</a>
        </>
      )}
      {!system && children}
    </span>
  );
}
