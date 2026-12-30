import { test } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import { SIGNED_FILES, signatureProblem, type Downloaded } from "./release-signature.ts";

const [WINDOWS, LINUX] = SIGNED_FILES.map((f) => f.platform);
/** A release's latest.yml, with the signature for apps up to 0.9.49 and the one for every app since. */
const feed = (old: string, signature: string) =>
  `version: 0.10.0\nreleaseDate: '2026-12-30T13:51:30.592Z'\npoessentialSignature: '${old}'\npoessentialSignature2: '${signature}'\n`;
// The real release v0.10.0 of 30 December 2026.
const EXE: Downloaded = {
  sha512: "slmN6noolE5CEtWyAZUMM5ij58qsdzXFXtFjmC3zGDfSAI3x4d4iKygaZ4uZRzQNQ37c7+WuoQVg37/yOOmbbA==",
  feed: feed(
    "b70U8ucvSXdXEuC8Hp/1ont9N8xYjzwPEc3203I+Amw4RSNtjUJaSzxbqXFEqYEfSclzG2WXwNN1X69TJpJKBA==",
    "kjsj88X8+b9E2JMNMAL4Q5TYyd1c5K4M/PJLiGclnpTstZ/tTun3LLqLQgLYRaIt/dXcCYcr5NZkxc4Rd+3LAg==",
  ),
};
const APPIMAGE: Downloaded = {
  sha512: "GntH5gNO+lLL6gcACJf8FoozH0I5jCBpONfVcUKOSubrJgmm7bgqKkd28SYsyKJViqwtWCQ0hdM8BI+im8rR6A==",
  feed: feed(
    "n2RomuR5PQKLWgrS/zw9QBCkLLkoMbshZASN1FgQ472kqljVnQnoEeTNDKsJ2EUPrGFTxktZh6B2t29FcJbgCw==",
    "AHNHdsRXVyaCsl9ZE+5FSLFYe7OD3uLu6LJG66n+ZiIyCkThTgE5tMnRsJvXUIcJ0CBSCg5NUrS6okwG4/CiDg==",
  ),
};

test("accepts a release the owner signed", () => {
  assert.equal(signatureProblem("0.10.0", WINDOWS, EXE), undefined);
  assert.equal(signatureProblem("0.10.0", LINUX, APPIMAGE), undefined);
});

test("refuses another file, and an older signed one passed off as a new version", () => {
  assert.match(signatureProblem("0.10.0", WINDOWS, { ...EXE, sha512: `A${EXE.sha512.slice(1)}` })!, /not the owner's/);
  assert.match(signatureProblem("0.10.1", WINDOWS, EXE)!, /not the owner's/);
});

test("refuses the signed file of the other system", () => {
  assert.match(signatureProblem("0.10.0", WINDOWS, APPIMAGE)!, /not the owner's/);
  assert.match(signatureProblem("0.10.0", LINUX, EXE)!, /not the owner's/);
});

test("refuses a missing signature, the older kind that names no system, and one made with another key", () => {
  const older = EXE.feed.replace(/^poessentialSignature2.*\n/m, "");
  assert.match(signatureProblem("0.10.0", WINDOWS, { ...EXE, feed: older })!, /no signature/);
  const { privateKey } = generateKeyPairSync("ed25519");
  const other = sign(null, Buffer.from(`PoEssential update v2\nplatform win32\nversion 0.10.0\nsha512 ${EXE.sha512}\n`), privateKey);
  assert.match(signatureProblem("0.10.0", WINDOWS, { ...EXE, feed: feed("", other.toString("base64")) })!, /not the owner's/);
});
