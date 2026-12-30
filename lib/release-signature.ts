// Whether a release was signed by the owner. The app's updates are signed on the owner's PC with a
// key that never goes to GitHub, and installed apps refuse an update without that signature
// (overlay/src/main/updateSignature.ts in the app repository). The deploy asks the same of the
// files the site links to, so being able to publish releases is not enough to put another program
// on the site. It doesn't cover someone who can also change this repository, or a file replaced
// after the deploy: the hourly check looks for that. Pure: no network or file access here;
// scripts/check-signature.ts does that.

import { createPublicKey, verify } from "node:crypto";
import { LINUX_FILE, WINDOWS_FILE } from "./release.ts";

/** The public half of the update key, as in the app. A new key there must be added here too. */
const PUBLIC_KEYS = [
  "-----BEGIN PUBLIC KEY-----\nMCowBQYDK2VwAyEANlVkWuAqixqJLdDNprbbHfc2rgrxgMaerc7IAVugBVs=\n-----END PUBLIC KEY-----\n",
];

/** The files to check: where each one's signature is, and the system it has to be signed for. */
export const SIGNED_FILES = [
  { file: WINDOWS_FILE, feed: "latest.yml", platform: "win32" },
  { file: LINUX_FILE, feed: "latest-linux.yml", platform: "linux" },
] as const;

export interface Downloaded {
  /** Base64, worked out from the file itself. */
  sha512: string;
  /** The text of the release's latest.yml or latest-linux.yml, which holds the signature. */
  feed: string;
}

/**
 * Why this file is not proven to be the owner's `version` for `platform`, or undefined when it is.
 * Asks for the signature apps since 0.9.50 ask for. The older one beside it (`poessentialSignature`)
 * doesn't name the system and is only there for older apps.
 */
export function signatureProblem(version: string, platform: string, got: Downloaded, keys = PUBLIC_KEYS): string | undefined {
  const signature = /^poessentialSignature2: '?([A-Za-z0-9+/]{86}==)'?\s*$/m.exec(got.feed)?.[1];
  if (!signature) return "it carries no signature";
  const signed = Buffer.from(`PoEssential update v2\nplatform ${platform}\nversion ${version}\nsha512 ${got.sha512}\n`);
  const ok = keys.some((key) => verify(null, signed, createPublicKey(key), Buffer.from(signature, "base64")));
  return ok ? undefined : "its signature is not the owner's for this system, version and file";
}
