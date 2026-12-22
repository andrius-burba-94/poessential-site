"use client";

import { useEffect } from "react";

// A link to something inside a closed fold-out opens it. Newer browsers do that by themselves; this
// is for the ones that don't, where the link would otherwise lead nowhere.
export function OpenLinked() {
  useEffect(() => {
    const open = () => {
      const id = window.location.hash.slice(1);
      const target = id ? document.getElementById(id) : null;
      const foldOut = target?.closest("details");
      if (!target || !foldOut || foldOut.open) return;
      foldOut.open = true;
      target.scrollIntoView();
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);
  return null;
}
