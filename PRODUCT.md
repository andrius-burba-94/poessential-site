# Product

<!-- impeccable:product-schema 1 -->

This file describes the **website** poessential.com. The desktop app has its own PRODUCT.md in the
PoEssential repository; where the two disagree about the app, the app's README and
`docs/features.md` win (decision 11 in `docs/decisions.md`).

## Platform

web

## Stack

Next.js, built as static files and served by nginx on the owner's VPS (owner's choice, decision 12).

## Users

Path of Exile 1 and 2 players on Windows or Linux who have just heard of PoEssential, usually from a
link. Two groups, addressed equally (owner's answer):

- **Guide followers**, who follow someone else's build guide and want to know whether a drop fits it.
- **Own-build players**, who have their own Path of Building build and want to know what an item
  does to their DPS, life and EHP.

They arrive wary: this is an unsigned third-party tool for a game with rules about third-party
tools. Their job on the site is to understand how much the app does, decide whether it is safe, and
download the right file.

## Product Purpose

Present PoEssential clearly, send people to its GitHub repository, and offer a download that always
matches the latest GitHub Release. Success is a visitor who knows what the app does and what it
does not touch, and who gets the correct installer with a checksum they can verify.

## Positioning

From the app repository (repository description, README and the app's own PRODUCT.md; last compared
with version 0.11.0 on 31 December 2026):

- One line: "Helps you follow your build guide while you play."
- Longer: "Helps you follow a build guide in Path of Exile 1 and 2, with the numbers from Path of
  Building. Check any item with one hotkey, compare your passive tree with the guide's, see why your
  character is weaker than the guide and what a patch changed for your build, and get a loot filter
  for it. Windows and Linux."
- Its core is "keep or skip?" for any item with one hotkey (Keep, Craft, Maybe or Skip). A second
  hotkey shows what an item sells for. Around that sit the planning tools: item targets with trade
  search, the passive tree, the guide gap, patch impact and the loot filter.
- One item copy (Ctrl+C) per check or price, one chat command (`/hideout`) per press of the hideout
  hotkey (F5), and no memory reading. The site says so and links to Grinding Gear Games' rules for
  tools, but never says that the app follows them (decision 62). The price check's live search uses
  trade site addresses that aren't documented for apps; the site says what the rules say about that,
  and that it can be switched off (decision 69).

The website never introduces it as "an item checker". The website's own position: it says only
what the repository can back up.

## Operating Context

- Visitors mostly come from a desktop or gaming PC, sometimes from a phone link they will act on
  later at their PC.
- The app ships very often (64 releases, 8 on 20 December 2026), so version, date and checksum are
  read from the GitHub Release at build time and never typed by hand.
- Hosting is the owner's own server; statistics come from server logs only.

## Capabilities and Constraints

- The home page is one clear window with no scrolling on common desktop sizes (decision 19).
- At most three pages, fewer if possible; only content a working, professional site needs
  (decision 6). The repository docs are not mirrored.
- English only.
- Downloads link to GitHub Release files (Windows `.exe`, Linux `.AppImage`); binaries are not
  rehosted.
- The Windows installer is not code-signed. The site explains the Windows SmartScreen warning
  plainly and says "isn't code-signed", never "yet" (decision 9).
- No tracking script, no cookies, no newsletter, no accounts in Phase 1.
- Contact is mainly through GitHub (issues, private security reports), plus one email address for
  everything else, contact@poessential.com (decision 43).
- Later, not built or designed now and not to be promised on the site: a Maxroll-style build-guide planner,
  public sign-up with approved authors, statistics.
- Targets: Lighthouse 95+ in every category on the mobile test, WCAG AA, keyboard navigation,
  reduced motion respected.

## Brand Commitments

- **Name:** PoEssential. README tagline: "Helps you follow your build guide while you play."
- **Voice:** plain and direct like the README, with a little Path of Exile flavour used sparingly
  (owner's answer).
- **Identity:** the approved home page design (direction G, 21 December 2026): a black page lit by
  one warm light, the Archivo typeface, gold as the only accent, and sharp pictures of the app's
  real interface. The owner's reference for "professional" is a polished gaming-tool landing page.
  They rejected the app's small-caps lettering, flat bordered boxes and a grey-and-bronze palette
  on the website. No GGG logos, no game artwork, nothing that looks official.
- **Required note:** "This product isn't affiliated with or endorsed by Grinding Gear Games in any
  way." Never use GGG logos or official-looking branding.
- **Prices:** listings are asking prices, never what an item is "worth" (the app's own rule).
- **Terms:** the four verdicts are Keep, Craft, Maybe and Skip. Game terms follow Path of Exile
  (prefix, suffix, tier, DPS, EHP, loadout).

## Evidence on Hand

- Sharp captures of the app's panel and windows, from the app's own design preview with sample data:
  `public/images/`, made with `design/tools/`.
- Real screenshots and clip frames from the app repository in `design/assets/`: `in-game.webp`,
  `home.webp`, `item-targets.webp`, `passive-tree.webp`, `filter.webp`, `gap.webp`, `patch.webp`,
  `tree.webp`, and the app icon `icon.png`.
- Four short clips in the app repository under `docs/videos/` (filter, gap, patch, tree).
- Every release has SHA-256 digests for both files, published by GitHub.
- The app is MIT-licensed and open source.
- There are no testimonials, user counts, reviews, press or awards. None may be invented.

## Product Principles

1. **Say only what the repository backs.** No invented numbers, quotes or promises.
2. **Answer the wary visitor first.** What it does, what it does not touch, why Windows warns.
3. **The download must be verifiable.** Version and date sit next to the button, the checksum in the
   optional "Check the file" (decisions 41 and 58).
4. **Every page needs a reason to exist.** Fewer pages, less text, nothing decorative that costs
   loading time.

## Accessibility & Inclusion

WCAG AA. Full keyboard navigation with visible focus. Reduced motion respected. Meaning never
carried by colour alone, matching the app's own rule for colour-blind players.
