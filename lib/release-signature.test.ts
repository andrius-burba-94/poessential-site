import { test } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import { signatureProblem } from "./release-signature.ts";

// The real release v0.9.29 of 23 December 2026.
const WINDOWS = "/qeLQpvd8qwVXhAxpfxot6AzcZ3F3WyKd2bk/TsDk5Qhf0hoFf7E85mRcqGDyW2kfeBNWRJwaFDNQ0CfAEvH+g==";
const LINUX = "+sq5SOo3tVw2tYsDa5Z/b4g56trdmJxNCFYJwtUrStd3ZGBUe7s7vDgscbzONnRDXeuaiv6QkVNPGbkgLeWnNA==";
const feed = (sha512: string, signature: string) =>
  `version: 0.9.29\npath: PoEssential-Setup-0.9.29.exe\nsha512: ${sha512}\nreleaseDate: '2026-12-23T18:48:40.428Z'\npoessentialSignature: '${signature}'\n`;
const WINDOWS_FEED = feed(WINDOWS, "VA5Ddjf7sSgfYT9gUM/wXCNxQ70syWBvpTT97o2EEOVmvfDsHPxSIWlxda0VtSAjs/XrNv53OjfLWR5RWsVwAg==");
const LINUX_FEED = feed(LINUX, "90BF7nxRkf+Awprmi2LC4HXZj9SvI7tUikK72b/mkxqNlcWnmWm8MRTmA9bZgpPb9M7T2B8ij/+OTaq90s23BQ==");

test("accepts a release the owner signed", () => {
  assert.equal(signatureProblem("0.9.29", WINDOWS, WINDOWS_FEED), undefined);
  assert.equal(signatureProblem("0.9.29", LINUX, LINUX_FEED), undefined);
});

test("refuses another file, another version, and the other system's signature", () => {
  assert.match(signatureProblem("0.9.29", `A${WINDOWS.slice(1)}`, WINDOWS_FEED)!, /not the owner's/);
  assert.match(signatureProblem("0.9.30", WINDOWS, WINDOWS_FEED)!, /not the owner's/);
  assert.match(signatureProblem("0.9.29", WINDOWS, LINUX_FEED)!, /not the owner's/);
});

test("refuses a missing signature and one made with another key", () => {
  assert.match(signatureProblem("0.9.29", WINDOWS, WINDOWS_FEED.replace(/poessential.*/, ""))!, /no signature/);
  const { privateKey } = generateKeyPairSync("ed25519");
  const other = sign(null, Buffer.from(`PoEssential update v1\nversion 0.9.29\nsha512 ${WINDOWS}\n`), privateKey).toString("base64");
  assert.match(signatureProblem("0.9.29", WINDOWS, feed(WINDOWS, other))!, /not the owner's/);
});
