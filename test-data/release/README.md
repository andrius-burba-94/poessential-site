# Recorded release responses

Used by the unit tests in `lib/`. Never read by the build.

- `latest-v0.9.25.json`, `latest-v0.9.23.json`: real responses from
  `GET /repos/andrius-burba-94/PoEssential/releases/tags/{tag}` (the same shape as `releases/latest`),
  trimmed: the author, uploader and release notes are removed; every file entry is kept.
- `rate-limited-403.json`: status, headers and body of GitHub's documented answer when the
  unauthenticated rate limit is used up. Written by hand from GitHub's documentation, with a
  documentation-only IP address, rather than by exhausting a real limit.

The tests derive the other failure cases (missing file, bad digest, prerelease and so on) from
`latest-v0.9.25.json`, one change each.
