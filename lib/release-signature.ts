// Whether a release was signed by the owner. The app's updates are signed on the owner's PC with a
// key that never goes to GitHub, and installed apps refuse an update without that signature
// (overlay/src/main/updateSignature.ts in the app repository). The deploy asks the same of the
// files the site links to, so someone who takes over the GitHub account can't put their own
// program on the site. Pure: no network or file access here; scripts/check-signature.ts does that.

import { createPublicKey, verify } from "node:crypto";

/** The public half of the update key, as in the app. A new key there must be added here too. */
const PUBLIC_KEYS = [
  "-----BEGIN PUBLIC KEY-----\nMCowBQYDK2VwAyEANlVkWuAqixqJLdDNprbbHfc2rgrxgMaerc7IAVugBVs=\n-----END PUBLIC KEY-----\n",
];

/**
 * Why this file is not proven to be the owner's `version`, or undefined when it is. `feed` is the
 * release's latest.yml or latest-linux.yml, which holds the signature; `sha512` (base64) is worked
 * out from the file itself.
 */
export function signatureProblem(version: string, sha512: string, feed: string, keys = PUBLIC_KEYS): string | undefined {
  const signature = /^poessentialSignature: '?([A-Za-z0-9+/]{86}==)'?\s*$/m.exec(feed)?.[1];
  if (!signature) return "it carries no signature";
  const signed = Buffer.from(`PoEssential update v1\nversion ${version}\nsha512 ${sha512}\n`);
  const ok = keys.some((key) => verify(null, signed, createPublicKey(key), Buffer.from(signature, "base64")));
  return ok ? undefined : "its signature is not the owner's for this version and file";
}
