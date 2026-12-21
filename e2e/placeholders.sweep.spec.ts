// Words still waiting for the owner are written in square brackets, such as "[log retention:
// waiting for the owner]". None may reach a built page. Reads the exported files directly, so it
// covers every page, and runs once (Chromium project only).
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "./support";

const OUT = fileURLToPath(new URL("../out/", import.meta.url));

/** The visible words of an HTML file: scripts, styles and tags removed. */
const words = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ");

test("no built page still shows a placeholder in square brackets waiting for the owner's answer", () => {
  const pages = readdirSync(OUT, { recursive: true, encoding: "utf8" }).filter((f) =>
    f.endsWith(".html"),
  );
  expect(pages.length, "built pages found in out/").toBeGreaterThan(0);
  const found = pages.flatMap((file) =>
    [...words(readFileSync(join(OUT, file), "utf8")).matchAll(/\[[^\][]{2,120}\]/g)].map(
      (m) => `${file}: ${m[0]}`,
    ),
  );
  expect(found).toEqual([]);
});
