// No picture names a real person (decision 47: the sample guide's title is made neutral at
// capture time). A light guard: the picture files' names and every alt text on every built page
// are checked against a short list of guide authors' names. Reads the exported files directly and
// runs once (Chromium project only). Add a name here when a capture shows one.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "./support";

const OUT = fileURLToPath(new URL("../out/", import.meta.url));

const REAL_NAMES = [
  "Fubgun",
  "Mathil",
  "Zizaran",
  "Pohx",
  "Palsteron",
  "Ziggyd",
  "Goratha",
  "Ghazzy",
  "Steelmage",
  "Lolcohol",
  "Crouching Tuna",
  "Imexile",
];

const files = () => readdirSync(OUT, { recursive: true, encoding: "utf8" });
const named = (text: string) =>
  REAL_NAMES.filter((name) => text.toLowerCase().includes(name.toLowerCase()));

test("no picture file name or alt text names a real person", () => {
  const all = files();
  const pictures = all.filter((f) => /\.(webp|png|jpe?g|avif|gif|svg)$/i.test(f));
  const pages = all.filter((f) => f.endsWith(".html"));
  expect(pictures.length, "pictures found in out/").toBeGreaterThan(0);
  expect(pages.length, "pages found in out/").toBeGreaterThan(0);

  const found = [
    ...pictures.flatMap((f) => named(f).map((name) => `${name} in the file name ${f}`)),
    ...pages.flatMap((page) =>
      [...readFileSync(join(OUT, page), "utf8").matchAll(/\balt="([^"]*)"/g)].flatMap((m) =>
        named(m[1]).map((name) => `${name} in an alt text on ${page}: "${m[1].slice(0, 60)}"`),
      ),
    ),
  ];
  expect(found).toEqual([]);
});
