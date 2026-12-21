import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadRelease } from "./load-release.ts";

function withFile(content: string | null, check: (file: string) => void) {
  const dir = mkdtempSync(join(tmpdir(), "load-release-"));
  try {
    const file = join(dir, "release.json");
    if (content !== null) writeFileSync(file, content);
    check(file);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test("loadRelease reads and checks data/release.json", () => {
  const text = readFileSync(new URL("../test-data/release/latest-v0.9.25.json", import.meta.url), "utf8");
  withFile(text, (file) => assert.equal(loadRelease(file).version, "0.9.25"));
});

test("a missing data/release.json says how to fetch it", () => {
  withFile(null, (file) =>
    assert.throws(() => loadRelease(file), {
      message:
        "data/release.json is missing; run the build through npm (npm run build or npm run dev), which fetches the release first.",
    }),
  );
});

test("a damaged data/release.json gives a clear sentence, not a raw SyntaxError", () => {
  for (const content of ["", '{"tag_name":"v0.9.25",', "\u0000\u0000"]) {
    withFile(content, (file) =>
      assert.throws(() => loadRelease(file), {
        name: "Error",
        message: "data/release.json is not valid JSON; run npm run build again to fetch the release afresh.",
      }),
    );
  }
});

test("a data/release.json that is valid JSON but fails the checks is refused", () => {
  withFile('{"tag_name":"v0.9.25","draft":false,"prerelease":true}', (file) =>
    assert.throws(() => loadRelease(file), /is a prerelease/),
  );
});
