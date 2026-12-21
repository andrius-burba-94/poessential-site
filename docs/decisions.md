# Decision log: poessential.com

Short record of what was decided, by whom, and why. Newest at the bottom.

| # | Date | Decision | Why | Decided by |
|---|------|----------|-----|------------|
| 1 | 2026-12-21 | Home page speaks to guide followers and own-build Path of Building players equally. | Both groups are named as equally important in PRODUCT.md. | Owner |
| 2 | 2026-12-21 | The site has its own calm, minimal identity. The app's Path of Exile styling appears only inside screenshots and clips. | The brief asks for fresh and minimal; the game look stays binding for the app, not the site. | Owner |
| 3 | 2026-12-21 | Later guides are a full planner in the style of Maxroll (gear, passive tree, skills), not just a build link with notes. | Owner's product goal. Phase 1 builds none of it, but the stack must be able to grow into it. | Owner |
| 4 | 2026-12-21 | Later accounts: anyone may sign up, only approved people may publish guides. | Keeps spam and moderation small while allowing a public community. | Owner |
| 5 | 2026-12-21 | Website code lives in a new public repository, separate from the app. | Branch protection on private repos needs a paid GitHub plan; public also matches the app's MIT licence. The app repo ships many releases a day and stays untouched. | Owner |
| 6 | 2026-12-21 | At most 3 pages, fewer if possible. Only content that a working, professional site needs; the repo docs are not mirrored. | Minimal design needs a reason for every page. | Owner |
| 7 | 2026-12-21 | Contact is mainly through GitHub (issues, private security reports). One email address for everything else. No newsletter. | No inbox to watch for bugs; no mailing list to run. | Owner |
| 8 | 2026-12-21 | English only. Voice has some Path of Exile flavour, used sparingly. | Owner's taste. | Owner |
| 9 | 2026-12-21 | The site says "the installer isn't code-signed", without "yet". | There is no firm plan to buy a certificate, so "yet" would be a promise. | Owner |
| 10 | 2026-12-21 | Measurement is server-side: web server logs feeding dashboards (Grafana and Loki named as a wish). No tracking script, no cookies. Exact tooling to be settled after looking at the VPS. | Owner wants logs, statistics and graphs in one place; the brief rules out heavy trackers. | Owner, tooling open |
| 11 | 2026-12-21 | README and docs/features.md are the source of truth for claims. PRODUCT.md is treated as out of date (it still says Path of Exile 1 only and "installer not built yet"). | The two disagree; the README matches the released app. | Coordinator |
| 12 | 2026-12-21 | Stack: Next.js, built as static files for Phase 1 and served directly by nginx. | Owner's choice after a measured comparison with Astro. On a typical home PC and broadband the two load identically (0.141 s against 0.142 s). The owner already maintains other Next.js 16 sites, and the later planner is a large interactive app. The Coordinator and Critic leaned slightly to Astro for lighter pages (60 KB against 212 KB) and simpler security headers. | Owner |
| 13 | 2026-12-21 | The home page is one full window with no scrolling: the most important information, the download, and a button to the full feature list. | Owner's request after seeing the long-scroll mockups: punchy first, detail one click away. | Owner |
| 14 | 2026-12-21 | The site presents PoEssential as a build companion with five tools (item check, passive tree, guide gap, patch impact, loot filter), never as "an item checker". | Owner: "The application has outgrown being just a simple item checker long ago." The GitHub repository description said "Item checker" at the time; the owner has since changed it (checked 21 December). | Owner |
| 15 | 2026-12-21 | Look: minimal and futuristic, with more punch. This replaces "calm" from decision 2; the site still has its own identity, separate from the app. Wording follows the repository as updated on 21 December: "Helps you follow your build guide while you play." | Owner, after seeing directions A to C: "add a little bit more punch into the website while keeping it minimal and futuristic", and "I have updated the GitHub with what the application actually does". | Owner |
| 16 | 2026-12-21 | The site should feel like a site for a Path of Exile tool: the app's own lettering, frame lines, item-name plates and rarity colours, on a bright, grey palette with dark only here and there. This replaces decision 2 (a look separate from the app) and the "minimal" in decision 15. | Owner, after seeing direction D: "Maybe we are going with too minimal approach? This does not feel like a website for a Path of Exile tool/game", and "Don't go too dark, with a little bit here and there, but try keeping the pallet bright, gray-ish." | Owner |
| 17 | 2026-12-21 | The home page scrolls again (replaces decision 13). | Owner: "Let it scroll." | Owner |
| 18 | 2026-12-21 | The design must also carry the later build guides, so the design round includes vision mockups of a guides list and one guide page. They are for the team only: the first live site shows and promises no guides. | Owner: "it does not fit the guides feeling as well, which will come in later parts, but we still must see the vision"; honesty rule from the brief (no "coming soon" promises). | Owner, Coordinator |
| 19 | 2026-12-21 | The home page is one clear window with no scrolling (back to decision 13; replaces 17). Build guides are left for later and are not designed now (replaces the vision work in 18). | Owner, after seeing direction E: "The website does not look professional at all. Let's go with a clear one pager instead of a scroll after all. We'll add builds later." | Owner |
| 20 | 2026-12-21 | Look: a polished gaming-tool landing page, built on the black readout design (D). Not the app's small-caps lettering, not flat bordered boxes, not the grey-and-bronze colours of direction E. This replaces decision 16. | Owner's answers: what looked unprofessional in E was "the lettering", "flat boxes and borders" and "the colours"; the reference is a "polished gaming-tool site" (Overwolf apps, Mobalytics landing pages: glossier, more atmosphere, bolder imagery, one clear call to action); closest so far was "D, black readout". | Owner |
| 21 | 2026-12-21 | The home page design is direction G, "Clear one page": black with one warm light, gold as the only accent, the app's real Keep and Skip panels captured at three times size, one row naming the five tools, no scrolling. It is fixed; the other pages extend it. | Owner, on seeing it: "Yes, this is much better and what I expected." The version before it was rejected with a screenshot from a 2000-pixel-wide monitor: blurry enlarged picture, numbers shown twice, empty space, three accent colours. | Owner |
| 22 | 2026-12-21 | The build is handed to a new session with a written plan, the approved design, and a team of eleven agents covering building, testing, security and maintenance. | Owner: "I want at least 7 agents which are related to building, maintaining and testing the website." | Owner |
| 23 | 2026-12-21 | On a phone the home page shows the headline, then the Keep panel (cut to its top part with a fade), then the download buttons, all on the first screen; the sentence and fine print follow. | Owner: "the main thing of the application is down in the website, not visible until scrolled, while it should be the main attraction. Maybe it'd be possible to fit into the top of the screen with downloads underneath it." | Owner |
| 24 | 2026-12-21 | The handoff package keeps everything about the server outside the repository folder, in `private/` beside it. Subagents never run commands on the server. Rebuilds after an app release come from a scheduled check in the site repository, because the app publishes releases as drafts signed on the owner's PC. | The Critic's review of the package found server details in files bound for the public repository, and that the app's release workflow only uploads drafts. | Coordinator |
| 25 | 2026-12-21 | The public GitHub repository is named `poessential-site`. | Owner, asked to choose between `poessential.com` and `poessential-site`: "Use poessential-site". | Owner |
| 26 | 2026-12-21 | Release dates on the site are shown as UTC dates, the time zone GitHub records them in. | One fixed rule for every visitor; the date may differ by one day from the visitor's own calendar. Small and reversible. | Coordinator |
| 27 | 2026-12-21 | Commits in this repository use the owner's GitHub no-reply address, not a personal email. | The history is public and permanent; GitHub still credits the owner's account. | Coordinator |
| 28 | 2026-12-21 | Pull requests merge by squash only, and their branches are deleted after the merge. | One commit per step on `main`, easy to read and to roll back. Small and reversible. | Coordinator |
| 29 | 2026-12-21 | Repository security settings: only GitHub's own actions, pinned to full commit SHAs; private vulnerability reporting on; Dependabot alerts on; workflows from all outside contributors wait for approval; CI installs with `--ignore-scripts`. | Security review of step 0. Costs nothing and narrows what a later workflow change or a fork could do. Dependabot update pull requests stay in step 2. | Coordinator, on the security engineer's advice |
| 30 | 2026-12-21 | Every page gets the Grinding Gear Games sentence from the shared layout, and step 0 adds a plain not-found page. | The tester found Next's default not-found page had no sentence and used inline `style` attributes, which break the rule and the step-7 security policy. Its design follows in step 6. | Coordinator, on the tester's finding |

Consequences of decision 12 that the build must handle:

- Static export cannot use the caching features new Next.js 16.5 projects enable by default (`cacheComponents`, `partialPrefetching`); they stay off until the site needs a server.
- The exported pages carry small built-in scripts, so a strict Content-Security-Policy needs script hashes generated at build time.
- Every page ships about 133 KB of framework script, so fonts, images and clips must be budgeted to keep Lighthouse at 95+ on the mobile test.
- One background request returned "not found" in the test build (`/download/__next.download.__PAGE__.txt`). Cause not yet established; check it in the first build step.

## Server

What was found on the VPS on 21 December 2026 is in `../private/server-notes.md`, beside the
repository folder and never part of it. Nothing on the server has been changed.

## Proposed, waiting for the owner

- **Sitemap (three pages).** Home: one window with what the app is, its five tools shown on real screens, the download and a link to Features. Features: how it works and the full feature list. Download and safety: both files with version, date, size and SHA-256, the Windows warning, what Linux needs, updates, and at its foot what the server logs and the contact address.
- **Features and Download pages.** Each needs a rendered mockup in the approved system and the owner's yes before it is built.

## Open

- Which email address to show, and where mail for the domain is handled (matters for DNS).
