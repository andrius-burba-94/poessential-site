import { test } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import { SIGNED_FILES, signatureProblem, type Downloaded } from "./release-signature.ts";

const [WINDOWS, LINUX] = SIGNED_FILES;
const feed = (signature: string) => `version: 0.9.29\nreleaseDate: '2026-12-23T18:48:40.428Z'\npoessentialSignature: '${signature}'\n`;
// The real release v0.9.29 of 23 December 2026.
const EXE: Downloaded = {
  start: "MZ\x90\0",
  sha512: "/qeLQpvd8qwVXhAxpfxot6AzcZ3F3WyKd2bk/TsDk5Qhf0hoFf7E85mRcqGDyW2kfeBNWRJwaFDNQ0CfAEvH+g==",
  feed: feed("VA5Ddjf7sSgfYT9gUM/wXCNxQ70syWBvpTT97o2EEOVmvfDsHPxSIWlxda0VtSAjs/XrNv53OjfLWR5RWsVwAg=="),
};
const APPIMAGE: Downloaded = {
  start: "\x7fELF\x02",
  sha512: "+sq5SOo3tVw2tYsDa5Z/b4g56trdmJxNCFYJwtUrStd3ZGBUe7s7vDgscbzONnRDXeuaiv6QkVNPGbkgLeWnNA==",
  feed: feed("90BF7nxRkf+Awprmi2LC4HXZj9SvI7tUikK72b/mkxqNlcWnmWm8MRTmA9bZgpPb9M7T2B8ij/+OTaq90s23BQ=="),
};

test("accepts a release the owner signed", () => {
  assert.equal(signatureProblem("0.9.29", WINDOWS, EXE), undefined);
  assert.equal(signatureProblem("0.9.29", LINUX, APPIMAGE), undefined);
});

test("refuses another file, and an older signed one passed off as a new version", () => {
  assert.match(signatureProblem("0.9.29", WINDOWS, { ...EXE, sha512: `A${EXE.sha512.slice(1)}` })!, /not the owner's/);
  assert.match(signatureProblem("0.9.30", WINDOWS, EXE)!, /not the owner's/);
});

test("refuses the signed file of the other system", () => {
  assert.match(signatureProblem("0.9.29", WINDOWS, APPIMAGE)!, /not a program for that system/);
  assert.match(signatureProblem("0.9.29", LINUX, EXE)!, /not a program for that system/);
});

test("refuses a missing signature and one made with another key", () => {
  assert.match(signatureProblem("0.9.29", WINDOWS, { ...EXE, feed: "version: 0.9.29\n" })!, /no signature/);
  const { privateKey } = generateKeyPairSync("ed25519");
  const other = sign(null, Buffer.from(`PoEssential update v1\nversion 0.9.29\nsha512 ${EXE.sha512}\n`), privateKey);
  assert.match(signatureProblem("0.9.29", WINDOWS, { ...EXE, feed: feed(other.toString("base64")) })!, /not the owner's/);
});
