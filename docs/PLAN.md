# Build plan for poessential.com

Status on 30 December 2026: steps 0 to 8 are done and https://poessential.com is live. The Home,
Features and Download pages are all approved by the owner. Step 9 is built: a new version of the app
goes on the site by itself. Changes to the site are still deployed by hand, each after the owner's
yes.

![Approved home page](../design/screenshots/home-2000x1170.png)

## 1. What we are building

A three-page static website that presents PoEssential, sends people to its GitHub repository and
offers the download.

| Page | Address | Content | Design status |
|---|---|---|---|
| Home | `/` | One window, no scrolling on a computer: what the app is and for whom, a picture that moves through its six tools, the download. On a phone: headline, picture, "Send the link to my PC", then the rest | **Approved** (direction G; changed by decisions 55, 58 and 61) |
| Features | `/features/` | A 15-second clip and how it works in three steps, the app's four answers, then every tool with a real picture | **Approved** (decisions 47 and 56) |
| Download | `/download/` | Both files with version, date and size; install steps; the first item check; and, folded away, four answers about trust, what Linux needs, updates, the optional checksums, what the server logs, and contact | **Approved** (changed by decisions 60 and 64) |
| Not found | `/404.html` | Short message and a link home | Follows the system; no approval needed |

The owner confirmed the three-page split (decision 46). The home page's "See how they work", "Is it
allowed?" and "what to click" links rely on it.

Not in this build, and not to be mentioned on the site: build guides, accounts, statistics pages.
They come later (decisions 3, 4 and 19).

## 2. Decisions already made

Full history and the owner's words: [`decisions.md`](decisions.md). The ones that shape the build:

- **Stack:** Next.js with static export (`output: "export"`), TypeScript, served as plain files by
  nginx. Chosen by the owner over Astro because they already maintain other Next.js sites.
- **Repository:** this folder becomes a new public repository, separate from the app, MIT licence.
- **Hosting:** the owner's own server, behind its existing nginx, deployed from GitHub Actions by a
  user that can only write this site's folder.
- **Measurement:** server logs only. No script, no cookies.
- **Contact:** GitHub for bugs and security reports, plus contact@poessential.com (decision 43).
- **Language:** English.

Things found while testing Next.js 16.5.3 that the build must handle:

- Static export does not work with `cacheComponents` or `partialPrefetching`, which
  `create-next-app` now switches on. Leave both off.
- Exported pages carry several small inline scripts, so a strict Content-Security-Policy needs
  their hashes generated after each build (step 7).
- Every page ships about 140 KB (gzip) of framework script; modern browsers skip a further 39 KB
  legacy file. Budget fonts and pictures so the mobile Lighthouse score stays at 95 or more.
  Budgets, measured on the home page in step 1: script 150 KB, font 55 KB, pictures 150 KB on a
  phone and 170 KB on a computer, the whole page 400 KB on a phone, at most 14 requests; judge
  Lighthouse by the median of 5 runs. The Features page, which is made of pictures, allows 200 KB
  of pictures and 20 requests on the phone test, within the same 400 KB total. The home page's
  later pictures and the clip load only when their turn comes or someone asks for them.
- In the test build one background request returned "not found"
  (`/download/__next.download.__PAGE__.txt`), from a link to a second page. Cause, found in
  step 0: a prefetching `<Link>` asks for `{page}/__next.{page}.__PAGE__.txt`, but the export
  writes `{page}/__next.{page}/__PAGE__.txt`. The site uses plain `<a>` links between pages, which
  also show that a slow page is loading and keep the keyboard's place (decision 57).
- The scaffold's own `AGENTS.md` warns that this Next.js version differs from older ones. Read the
  guides in `node_modules/next/dist/docs/` before writing code, starting with
  `app/guides/static-exports.md`.

## 3. The team

The Coordinator is the main session. The eleven agents are defined in
[`.claude/agents/`](../.claude/agents/). Builders make things; reviewers only read and report
(the tester may also write test files).

```mermaid
flowchart LR
  O([Owner]) -- approves gates --> C[Coordinator]
  C --> P[planner]
  P --> D[ui-designer]
  D --> F[frontend-developer]
  P --> B[backend-developer]
  P --> V[devops-engineer]
  F --> R{Reviews}
  B --> R
  V --> R
  R --> Q[qa-tester]
  R --> A[performance-auditor]
  R --> E[content-editor]
  R --> S[security-engineer]
  Q --> K[critic]
  A --> K
  E --> K
  S --> K
  K -- findings resolved --> C
  C -- results, then pull request on owner's yes --> O
  M[maintainer] -. after launch .-> C
```

| Agent | Kind | Owns |
|---|---|---|
| `planner` | Builder | Turns a step into tasks with acceptance checks; keeps the plan and decision log current |
| `ui-designer` | Builder | Mockups for Features and Download in the approved system; design review of built pages against the mockups |
| `frontend-developer` | Builder | Next.js pages, components, styles, fonts, pictures, and their unit tests |
| `backend-developer` | Builder | Release data from GitHub at build time, build scripts, the Content-Security-Policy hash step, and their tests |
| `devops-engineer` | Builder | CI, deploy workflow, the nginx site file and DNS records as drafts, branch protection |
| `qa-tester` | Reviewer, writes tests | Browser, layout, keyboard, accessibility and link tests; the one-window and phone checks |
| `performance-auditor` | Reviewer | Lighthouse, page weight budgets, picture and font cost |
| `content-editor` | Reviewer | Every sentence against the app repository; plain wording; the honesty rules |
| `security-engineer` | Reviewer | Dependencies, headers, secrets, the deploy key, workflow permissions, server changes |
| `critic` | Reviewer | Final gate on every pull request and every mockup: generic design, over-engineering, anything unprofessional |
| `maintainer` | Builder, after launch | Dependency updates, release-rebuild health, certificate and uptime checks, recapturing panels |

An earlier review suggested nine agents would do (folding `planner` into the Coordinator and
`performance-auditor` into `qa-tester`). The owner asked for many agents, so all eleven stay; skip
a reviewer for a change it has nothing to check, and say so.

### Who reviews what

| Change touches | Always | Also |
|---|---|---|
| Pages, styles, pictures | `critic`, `security-engineer`, `qa-tester` | `performance-auditor`, `content-editor`, `ui-designer` |
| Release data or build scripts | `critic`, `security-engineer`, `qa-tester` | `content-editor` |
| CI or deploy workflows | `critic`, `security-engineer`, `qa-tester` | |
| Server, DNS, TLS | `security-engineer` | The owner sees every command first; reviews stay private |
| A mockup | `critic`, `content-editor` | Then the owner |

## 4. The steps

One pull request each, in order. Steps 4 and 5 can run side by side once their mockups are
approved.

### Step 0: repository and skeleton
- **Owner gate:** creating the public repository (open question 3; the owner said yes, as
  `poessential-site`).
- `git init` in this folder. Confirm `../private/` is outside it. Write a short public
  `README.md` for the site repository.
- Scaffold Next.js with TypeScript and the app router. Set `output: "export"` and
  `trailingSlash: true`; remove `cacheComponents` and `partialPrefetching`. Pin exact versions.
- ESLint, `tsc --noEmit`, a first CI workflow running lint, type check and build on pull requests.
- Branch protection as `CLAUDE.md` describes.
- **Done when:** a pull request shows green checks, and `main` refuses a direct push.

### Step 1: design system and the home page
- Design tokens as CSS custom properties from [`DESIGN.md`](DESIGN.md). Plain CSS or CSS modules;
  no CSS framework. Avoid inline `style` attributes (they complicate the security policy in
  step 7).
- Archivo self-hosted as a Latin subset variable WOFF2, preloaded, `font-display: swap`.
- Top bar, footer, buttons, the home page including its phone layout, with placeholder release
  data from a fixture file.
- Panels through `srcset` at one, two and three times size.
- **Done when:** the built page matches `design/home-approved.html` side by side at 2000x1170,
  1440x900 and 390x844 (`ui-designer` signs off); fits one window at all five desktop sizes; on
  390x844 and 360x780 shows the panel and the download button without scrolling; works by
  keyboard; and Lighthouse mobile is 95 or more in every category.

### Step 2: full checks on every pull request
Brought forward so every later page is checked as it is built.
- Lint, type check, unit tests, build, Playwright (each page renders, no console errors, links
  resolve, keyboard order, the one-window fit at five desktop sizes, the phone first-screen check,
  no sideways scroll at 390 and 320), axe accessibility checks, Lighthouse CI with the 95
  thresholds and weight budgets, `npm audit --audit-level=high`. Dependabot for npm and GitHub
  Actions.
- `qa-tester` writes the browser tests; `frontend-developer` and `backend-developer` write unit
  tests for their own code.

### Step 3: release data
- A build-time module that reads
  `GET https://api.github.com/repos/andrius-burba-94/PoEssential/releases/latest` and returns:
  tag, version, published date, and for `PoEssential-Setup.exe` and
  `PoEssential-x86_64.AppImage` the size, the `sha256:` digest and the versioned download address
  `…/releases/download/{tag}/{name}`. (The `digest` field was checked on both files of v0.9.23.)
- **Fail closed:** if a file is missing, a digest is absent or malformed, or the release is a
  draft or prerelease, the build fails and the previous deploy stays live.
- Unit tests with recorded responses: normal, missing file, missing digest, malformed digest,
  prerelease, rate-limited.
- In CI send the workflow's `GITHUB_TOKEN` with the request.
- Find and fix the "not found" background request noted above if step 1 did not.
- **Done when:** home shows the live version and date, and a broken fixture fails the
  build with a clear message.

### Step 4: Download and safety page
- **Owner gates:** the mockup first; and ask open questions 1 and 2 before writing the contact and
  privacy text.
- Both files with full SHA-256 and a copy button, plain steps to check a checksum on Windows
  (`Get-FileHash`) and Linux (`sha256sum`), the Windows warning explained, Linux needs, updates,
  what the app touches, "All versions on GitHub".
- At the foot: what the server logs and for how long, and the contact address.
- **Done when:** every statement is confirmed by `content-editor` against the app's README and
  `SECURITY.md`.

### Step 5: Features page
- **Owner gate:** the mockup first.
- Three steps, then each tool with one sharp real picture. Capture fresh pictures from the app's
  preview where the existing ones are small or carry a burned-in caption or cursor.
- **Done when:** no picture is shown larger than its file, and the checks from step 2 pass.

### Step 6: site furniture
Done in step 6:
- Icons from `design/assets/icon.png`, downscaled only: `/favicon.ico` (16, 32 and 48 px), the
  existing 256 px `icon.png` and a 180 px apple touch icon.
- One title pattern ("PoEssential · Follow your build guide while you play", "Features ·
  PoEssential", "Download · PoEssential", "Page not found · PoEssential") and a description per
  page from its own words, set through `lib/page-metadata.ts`.
- Canonical addresses on `https://poessential.com` with the trailing slash, and Open Graph and
  X/Twitter (`summary_large_image`) tags from the same words.
- A 1200x630 link-preview picture, `public/og.png`, rendered in the approved look by
  `design/tools/render-og-image.mjs` from `design/tools/og-image.html`.
- `robots.txt` (everything allowed, points to the sitemap) and `sitemap.xml` (Home, Features,
  Download), written at build time by `app/robots.ts` and `app/sitemap.ts`. The not-found page
  is not listed and is marked noindex.
- `SECURITY.md`: report problems privately through GitHub's "Report a vulnerability".
- The not-found page already follows the site's design (decision 36).

### Step 7: security headers
- After each build, `scripts/page-policy.ts` (`lib/page-policy.ts`) computes the SHA-256 of every
  inline script per page and writes a `<meta http-equiv="Content-Security-Policy">` as the first
  element after `<meta charset>` in that page's `<head>`, before any script. Each page's policy:
  `default-src 'none'; script-src 'self' <its hashes>; style-src 'self'; img-src 'self'; font-src
  'self'; media-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'`. `connect-src` is for the
  router's own page-data requests.
- `npm run build:site` is the build and this step in one command. CI runs it, `npm run build` ends
  with it, and the deploy workflow must use one of the two, never `next build` alone.
- The build stops, writing nothing, when a page has an inline `<style>`, a `style` or `on…`
  attribute, a `javascript:` link, or a frame or embedded object. The pages have none of these, so
  nothing needs `'unsafe-inline'`. Keep it so in our code. Files from another domain are not caught
  by the build; the browser blocks them and the browser tests fail.
- The server sends the rest as fixed headers on every response, errors included:
  `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`,
  `Referrer-Policy: strict-origin-when-cross-origin`, a `Permissions-Policy` that turns off
  features the site never uses (not `clipboard-write`, which the Copy buttons need) and keeps full
  screen for the site's own clip, and
  `Content-Security-Policy: frame-ancestors 'none'; base-uri 'none'; form-action 'none'`. Only
  `frame-ancestors` needs the header; the other two also work from the page and are in both.
  `scripts/serve.mjs` sends the same headers for the browser tests, apart from
  `Strict-Transport-Security`, which browsers ignore over plain HTTP; copy the values from there.
- Confirmed by `security-engineer` on 22 December 2026: no violations on any page in Chromium,
  Firefox and WebKit, on a computer and a phone size. `e2e/policy.spec.ts` keeps checking it at a
  computer size.
- **Done when:** no `'unsafe-inline'` for scripts, no violations on any page, and an automated
  test fails if an exported page has an inline script whose hash is not in its policy.

### Step 8: server and first deploy
- **Owner gate for every server command, for DNS, and for the launch.** The full runbook is
  `../private/deploy-runbook.md`; it is private because it describes the server. Nothing from it
  goes into this repository.
- In the repository: the deploy workflow, `.github/workflows/deploy.yml`. One job builds the commit
  being deployed, with `npm run build:site` and without any deploy secret; it never takes files from
  a pull request's run (security review of step 2). A second job installs nothing, takes the built
  files, refuses an incomplete set, connects with a host key pinned in a secret (never fetched at
  deploy time) and copies them with `rsync --delete-delay --delay-updates`. It then fails unless the
  live home page is byte for byte the one just built (which includes the version), the not-found
  page answers 404, and the security headers are there. The deploy secrets belong to the GitHub
  environment `production`, limited to `main`, not to the repository as a whole. That environment
  must be created before the first run: GitHub would make a missing one without the limit. When the
  connection times out, the copy is tried up to three times; no other failure is repeated.
- Rollback is running the same workflow by hand with an earlier commit of `main`, then reverting the
  bad commit there. The oldest that can be deployed is step 7's, the first with `build:site`. The
  workflow runs by hand, and by itself for a new version of the app (step 9).
- Visit logs as the Download page promises (decision 44): nginx writes each visit twice, in full and
  with the address shortened (the last part of an IPv4 address zeroed, an IPv6 address cut to its
  first two groups). Full logs are deleted at just under 30 days, shortened ones within a year.
  Error logs hold addresses too; they are deleted with the full logs.
- Compression must match what Lighthouse CI measured: nginx's default `gzip_comp_level 1` makes the
  scripts about 155 KB, over the 150 KB budget. Set `gzip_comp_level 6` with `gzip_types` for this
  site only, with no pre-compressed files, then check the script size on the live site (performance
  review of step 2).
- **Done when:** the owner has said "go", the site answers on HTTPS for both `poessential.com` and
  `www` (which redirects), over IPv4 and IPv6, the runbook's checks
  pass, and the certificate renews in a dry run.

### Step 9: keeping downloads current
- `.github/workflows/update.yml` puts a new version of the app on the site by itself (decision 67).
  When the app's latest release is newer than the one on the live site, it starts the deploy of the
  commit that is live, which builds the site again with the new version, date, sizes and checksums.
  The site says which commit that is (`/commit.txt`, written by the deploy; the first deploy after
  this step was built has to be started by hand). Changes to the site
  that are merged but not deployed are not taken along.
- **How it starts.** By a schedule, twice an hour, which GitHub runs late: on 23 December 2026 it ran an
  hourly one twice in fifteen hours. So the owner's release command (`npm run sign-release` in the app
  repository) also starts it, right after publishing. "Run workflow" on the `update` page under
  Actions does the same.
- **The owner's signature is the approval.** Every deploy, also one started by hand, downloads both
  files and checks that they carry the owner's signature for that system and version
  (`scripts/check-signature.ts`, `lib/release-signature.ts`). It is the signature apps since 0.9.50
  ask for; its key is only on the owner's PC. If the app ever changes its key or what it signs, this
  check must change too, or every deploy stops.
- It never goes back to an older version and waits while another deploy is running. Each failed try
  makes GitHub email the owner. After three it stops; when the cause is fixed, start `deploy` from the
  Actions tab with the commit "live". The hourly check reports a site that is more than a day behind,
  at every run (it used to do so once a day at first, decision 53).
- **What stays by hand: words and pictures.** A new version can make a sentence on the site untrue,
  as 0.10.1 does with the hotkey. The automatic update keeps the words that are live, so for such a
  version: merge the site's change first, switch the `update` workflow off in the Actions tab, publish,
  start the deploy with the commit left empty (not "live", which would bring the old words back beside
  the new version), and once it has succeeded switch `update` on again. While it is off, neither the
  schedule nor the release command can start it; the command says so and publishes as usual.
- GitHub switches a workflow with a schedule off after 60 days without activity in the repository,
  and emails first. It is switched on again in the Actions tab.
- **Done when:** publishing an app release updates the site without anyone touching it.

### After launch
- Statistics from the access log. The owner asked for dashboards (Grafana and Loki were named);
  an earlier review suggested starting with a lighter report (GoAccess). Present both with their
  running cost and let the owner choose. This adds services, so it has its own
  approval.
- `maintainer` takes over the routine in section 7.

## 5. Verification before launch

Run by the reviewers, results shown to the owner in one summary:

- `qa-tester`: Chrome, Firefox, WebKit, and phone sizes; keyboard only; a screen reader pass on
  the home page; every link; the five desktop sizes and the phone first-screen check.
- `performance-auditor`: Lighthouse mobile and desktop on all pages; weight per page; the home
  page on a slow connection profile.
- `security-engineer`: dependency audit, headers on the live responses, TLS configuration, the
  deploy key's limits, no secrets or private details in the repository history.
- `content-editor`: every claim on every page against the app repository on that day.
- `critic`: the whole site once more, at 2000 pixels wide and on a phone.

## 6. Definition of done for the whole build

- Three pages live on `https://poessential.com`, the home page as approved.
- Downloads always match the latest release, with version, date and checksum.
- Lighthouse 95 or more in every category on the mobile test, on every page.
- No cookies, no third-party requests, no console errors.
- CI green on `main`; branch protection on; decision log current.
- The owner has seen the verification summary and said the launch is done.

## 7. Maintenance routine

| When | What | Who |
|---|---|---|
| Each app release | Confirm the site rebuilt and shows the new version and checksum; compare what changed in the app with the site's words and pictures | `maintainer`, `content-editor` |
| Weekly | Review Dependabot pull requests; run the full checks; prepare patch updates for review | `maintainer`, `security-engineer` |
| Monthly | Certificate renewal dry run; Lighthouse on the live site; broken-link check; confirm the `watch` and `update` workflows are still enabled | `maintainer` |
| When the app's panel or wording changes | Recapture the pictures and remake the clip (`design/tools/`, `design/clip/`); compare the site's wording with the README | `maintainer`, `content-editor` |
| On a Next.js security advisory | Assess and patch within a day. `.npmrc` holds back versions younger than 7 days; to let one urgent fix through, install it by name with `--min-release-age=0`, once, and say so in the pull request | `security-engineer` |

The maintainer prepares branches; the Coordinator asks the owner before opening or merging any
pull request, as for every other change.

## 8. Open questions for the owner

Ask these in plain English, at the point they are needed, not all at once.

1. **Contact address.** Answered: contact@poessential.com (decision 43). The domain already receives
   mail; the mailbox must exist before launch.
2. **Server logs.** Answered: in full for 30 days, then with addresses shortened for up to a year
   (decision 44). Set up the server's log rotation and shortening to match in step 8.
3. **Repository name.** Answered: `poessential-site` (decision 25).
4. **Statistics.** A light report or full dashboards? After launch.
5. **The README says the installer "isn't signed yet".** The site says "unsigned", by the owner's
   decision. Mention it once so they can align the README if they wish.
6. **Three pages.** Answered: Home, Features and Download (decision 46).
7. **Item pictures in screenshots.** Answered: fine, as the app shows them (decision 45).
