# Design specification

The home page design (direction G, "Clear one page") was approved by the owner on 21 December 2026
with the words "this is much better and what I expected". Treat it as fixed. The other two pages
extend it; they do not introduce a second look.

- Reference build: [`design/home-approved.html`](../design/home-approved.html). Open it in a
  browser. It is plain HTML with inline styles because of the tool it was drawn in; copy its
  values, not its markup style. It and the screenshots still show a gold diamond beside the name;
  the site uses the app's four-link logo instead (decision 48).
- Screenshots: [2000x1170](../design/screenshots/home-2000x1170.png),
  [1440x900](../design/screenshots/home-1440x900.png),
  [1366x650](../design/screenshots/home-1366x650.png),
  [phone first screen, 390x844](../design/screenshots/home-phone-390x844.png),
  [phone, whole page](../design/screenshots/home-phone-390-full.png).

![Approved home page at 1440 by 900](../design/screenshots/home-1440x900.png)

## The idea in one sentence

A black page lit by one warm light, with the app's real in-game panels as a sharp picture, one gold
accent, and nothing said twice.

## Colour

| Role | Value | Used for |
|---|---|---|
| Page | `#0A0B0D` | Background |
| Light | `rgba(242,170,76,.26)` fading to `.06` at 55% and transparent at 72% | One radial light behind the panels: `radial-gradient(52vw 62vh at 72% 46%, …)` |
| Text | `#F4F5F6` | Headline, labels, button text on dark |
| Text, secondary | `#CFD2D8` | The sentence under the headline |
| Text, muted | `#A9ADB6` | Fine print, captions, feature descriptions, footer |
| Navigation text | `#C9CCD2`, white on hover | Top links |
| Hairline | `#23262B` | The rule above the feature row |
| Outline | `#50545C` | Border of the secondary button |
| Gold | `#F2C46A` | "build guide" in the headline, the main button, the feature link, focus rings, text selection. The brand mark is the app's four-link logo in its own gold gradient (`#F2D38C` to `#B8975A`, decision 48) |
| On gold | `#15110A` | Text on the main button |

Gold is the only accent. Green, amber and red appear only inside pictures of the app. Do not add a
second accent, coloured glows under buttons, gradients on text, or glass panels.

Contrast on the page background, roughly: text 18:1, secondary 13:1, muted 7.5:1, gold 10:1. Re-measure in the build.

## Type

One family: **Archivo** (variable), self-hosted as one subset WOFF2 trimmed to the range the type
scale uses: width 100 to 125, weight 400 to 800. Fallback: `'Segoe UI', sans-serif`.

| Element | Width | Weight | Size | Line height | Tracking |
|---|---|---|---|---|---|
| Headline | 125% | 800 | `clamp(34px, min(3.5vw, 8.5vh), 70px)` | 0.98 | -0.03em |
| Name in the top bar | 125% | 800 | 21px | | -0.01em |
| Sentence under the headline | 100% | 400 | `clamp(18px, 1.5vw, 23px)` | 1.45 | |
| Main button | 100% | 800 | 18px | | |
| Secondary button | 100% | 700 | 16px | | |
| Navigation, feature titles | 100% | 500 / 700 | 16px | | |
| Fine print | 100% | 400 | 15px | 1.6 | |
| Feature descriptions | 100% | 400 | 14px | 1.4 | |
| Caption, footer | 100% | 400 | 13px | | |

Body default is 17px on 1.5. Numbers that line up use `font-variant-numeric: tabular-nums`.
The headline keeps "build guide" and "while you play." each on one line (`white-space: nowrap`).

## Layout of the home page

- The page is a column exactly one window tall: `min-height: 100vh`, top bar, main area that takes
  the remaining height, feature row, footer.
- Side padding: `max(clamp(20px, 4vw, 72px), calc((100vw - 1640px) / 2))`. Content never grows
  wider than 1640px.
- Main area: two parts side by side, centred vertically, gap `clamp(32px, 5vw, 96px)`. They wrap
  to one column on narrow screens.
  - Left, up to 760px wide: headline, sentence, two buttons, two lines of fine print. Gap
    `clamp(14px, 2.6vh, 28px)`.
  - Right: the two panels and a one-line caption.
- Panels: the Keep panel is `min(calc(100vh - 296px), 800px)` tall, never under 300px, width by
  its own proportions. The Skip panel sits behind it at 0.781 of that height, shifted down `9vh`
  and left by 22% so it tucks behind, darkened with `brightness(.62)`. It is hidden below 900px
  wide. Both have a soft dark drop shadow, no coloured glow.
- Feature row: a hairline, then five short items and the "See every feature" link in a grid,
  `repeat(auto-fit, minmax(min(100%, 170px), 1fr))`.
- Buttons are 60px tall with 12px corners. The main button is solid gold; the secondary is an
  outline.

The page must fit without scrolling at 2000x1170, 1920x960, 1440x900, 1366x650 and 1280x600. These
sizes are automated tests in the plan.

## Layout on a phone (below 700px wide)

The owner's rule: on a phone the app itself is the main attraction, visible without scrolling, with
the download right under it.

![Phone, first screen](../design/screenshots/home-phone-390x844.png)

- Order: top bar, headline, the Keep panel, the two download buttons, then the sentence, the fine
  print, the feature row and the footer. (The mockup does this with `order` inside one column;
  in the build, write the phone order into the markup if that is simpler and keeps the reading
  order sensible.)
- Top bar: 12px above, links at 14px with 20px between them.
- Headline: `clamp(30px, 8.6vw, 38px)`, 18px below the top bar.
- Panel: full width, cut to `min(46vh, 340px)` tall with an 8px radius and a fade over its last
  fifth (`mask-image: linear-gradient(#000 80%, transparent)`). It shows the verdict, the three
  numbers and the first guide rows. The Skip panel is hidden. Caption below it as on desktop.
- Download for Windows: full width. Linux AppImage below it.
- Gaps between these parts: 14px.
- Checked: at 390x844 and 360x780 the panel and both buttons are on the first screen; at 375x667
  the panel and the Windows button are, and the Linux button starts at the edge.

## Motion

- On load, the Keep panel rises 22px into place over 0.9s with `cubic-bezier(.16, 1, .3, 1)`; the
  Skip panel follows 0.14s later.
- The main button lifts 2px on hover over 0.2s.
- With reduced motion requested, neither happens.
- Nothing else moves. No scroll effects, no parallax, no looping animation.

## Pictures

- `design/assets/panel-keep.webp` (1410x2178) and `panel-skip.webp` (1410x1701) are the app's own
  in-game panel, captured at three times normal size from the app's design preview. They show the
  app's sample items. The caption on the page says so: "The in-game panel, drawn by the app's own
  code with its sample items."
- To capture again after the app's panel changes, follow the notes at the top of
  [`design/tools/capture-panels.mjs`](../design/tools/capture-panels.mjs).
- On the real site, serve each panel at one, two and three times size through `srcset`, with
  `width` and `height` set, the Keep panel loaded eagerly with high priority and the Skip panel
  lazily. Never show a picture larger than its file.
- The Features page's pictures are fresh captures of the app's own windows from its design preview,
  at three times size, made with [`design/tools/capture-features.mjs`](../design/tools/capture-features.mjs)
  (its header says how). Each has a tighter crop for phones (`-phone`), shown up to 520px wide and
  captured at four times size, so a 3x phone up to 430px wide never gets a picture smaller than
  its slot. The copies in `public/images/features/` are WebP, downscaled only: the large pictures
  at 640, 960, 1280, 1600 and 2048px (quality 90), the phone crops at 480, 720, 1080, 1290px and
  full size (quality 80, which looks the same at that size and keeps the phone page light). The
  in-game panel at the top is the home page's Skip panel, the same files.
  The sample guide's title is made neutral at capture time, and the passive tree, which is made
  up, carries a caption saying so (decision 47). The older screens in `design/assets/`
  (`home.webp`, `item-targets.webp`, `passive-tree.webp` and the clip frames) are not used.
- `design/assets/icon.png` is the app's icon, for the favicon.

## Words on the home page

Use these as written unless the app repository changes.

- Headline: "Follow your build guide while you play."
- Sentence: "Hover an item in Path of Exile 1 or 2, press one key, and know whether to keep it.
  Checked against your build guide, with numbers from Path of Building."
- Buttons: "Download for Windows", "Linux AppImage".
- Fine print, line 1: "Free and open source · Version {version}, {date} · SHA-256 {first 8}…{last 8}"
- Fine print, line 2: "One key press, one item copy; nothing reads the game's memory. Windows may
  warn about the unsigned installer: here's why." ("here's why" links to the Download page.)
- Feature row: Item check, "Keep, Craft, Maybe or Skip, and why." Passive tree, "Your tree beside
  the guide's." Guide gap, "Why you're weaker, and what to fix first." Patch impact, "What an
  update changed for your build." Loot filter, "Highlights your build's bases and uniques."
- Footer: the Grinding Gear Games sentence, "MIT License", "Privacy and contact".

## Designing the other two pages

Features and Download use the same colours, type, buttons, top bar and footer. They may scroll.
Each needs a rendered mockup checked at 2000x1170 and 1440x900 and the owner's approval before it
is built. Starting points:

- **Features.** How it works in three steps, then every tool with one real, sharp picture each and
  the wording from the app's `docs/features.md`. Avoid a grid of identical cards; let the pictures
  carry it.
- **Download and safety.** Both files with version, date, size and full SHA-256, how to check a
  checksum, why Windows may warn and what to click, what Linux needs, how updates work, what the
  app does and does not touch, and at the foot what the server logs and the contact address.

## What was tried and rejected

So that nobody repeats it: a serif "field guide" look, colour bands for the four verdicts, a pale
"quiet" page, segment-display numbers, the app's small-caps lettering on a grey page with bordered
boxes, a glassy version with pill tabs and three coloured glows, and a version with an enlarged
blurry screenshot, numbers shown twice and three accent colours. The owner's words on each are
in `docs/decisions.md`.
