// /.well-known/security.txt: where to report a security problem (RFC 9116). Written at build time,
// so the date it must carry, at most a year ahead, moves with every deploy.
import { SITE } from "../../../lib/page-metadata";

export const dynamic = "force-static";

export function GET() {
  const expires = new Date();
  expires.setUTCHours(0, 0, 0, 0);
  expires.setUTCDate(expires.getUTCDate() + 360);
  return new Response(
    [
      "# The app",
      "Contact: https://github.com/andrius-burba-94/PoEssential/security/advisories/new",
      "# This website",
      "Contact: https://github.com/andrius-burba-94/poessential-site/security/advisories/new",
      `Expires: ${expires.toISOString().replace(".000Z", "Z")}`,
      "Preferred-Languages: en",
      `Canonical: ${SITE}/.well-known/security.txt`,
      "",
    ].join("\n"),
    { headers: { "Content-Type": "text/plain; charset=utf-8" } },
  );
}
