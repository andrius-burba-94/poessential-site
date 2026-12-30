# Design specification

The home page design (direction G, "Clear one page") was approved by the owner on 21 December 2026
with the words "this is much better and what I expected". On 22 December 2026 the owner chose a set
of changes from an audit (decisions 52 to 64): the look stays, the page gained a moving picture with
a row of tools that chooses it, and most text became a little smaller. This document describes the
result; where it and the reference build differ, this document wins. The other two pages extend the
look; they do not introduce a second one.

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
| Hairline | `#23262B` | The rule above the row of tools |
| Outline | `#7A7F89` | Border of the secondary button and of words to click elsewhere |
| Gold | `#F2C46A` | "build guide" in the headline, the main button, the chosen tool and its line, links to more, the line under the current page in the menu, focus rings, text selection. The brand mark is the app's four-link logo in its own gold gradient (`#F2D38C` to `#B8975A`, decision 48) |
| On gold | `#15110A` | Text on the main button |

Gold is the only accent. Green, amber and red appear only inside pictures of the app, on the
names of its four answers beside those pictures on the Features page, and, amber alone, on the step
about Windows' warning on Download (decision 40). Do not add a
second accent, coloured glows under buttons, gradients on text, or glass panels.

Contrast on the page background, roughly: text 18:1, secondary 13:1, muted 7.5:1, gold 10:1. Re-measure in the build.

## Type

One family: **Archivo** (variable), self-hosted as one subset WOFF2 trimmed to the range the type
scale uses: width 100 to 125, weight 400 to 800. Until it arrives, Arial scaled to its width, so
nothing jumps; then `'Segoe UI', sans-serif`.

| Element | Width | Weight | Size | Line height | Tracking |
|---|---|---|---|---|---|
| Headline | 125% | 800 | `clamp(34px, min(3.3vw, 8vh), 62px)` | 0.98 | -0.03em |
| Name in the top bar | 125% | 800 | 21px | | -0.01em |
| Sentence under the headline | 100% | 400 | `clamp(17px, 1.3vw, 21px)` | 1.45 | |
| Main button | 100% | 800 | 17px | | |
| Secondary button | 100% | 700 | 15px | | |
| Navigation | 100% | 500 | 16px | | |
| Section headings on Download | 125% | 800 | 22px, 20px up to 820px wide | 1.2 | -0.01em |
| Questions on Download | 100% | 700 | 17px | | |
| Answers on Download | 100% | 400 | 15px | 1.6 | |
| The two kinds of player, tool names | 100% | 400 / 700 | 15px | 1.5 | |
| Fine print, tool descriptions, captions, footer | 100% | 400 | 13px | 1.4 to 1.55 | |

Nothing is smaller than 13px (12.5px for two links on a 320px phone).
Body default is 17px on 1.5. Numbers that line up use `font-variant-numeric: tabular-nums`.
The headline keeps "build guide" and "while you play." each on one line, unless a reader's wider text
spacing needs more room than there is.

## Layout of the home page

- The page is a column exactly one window tall: `min-height: 100vh`, top bar, main area that takes
  the remaining height, row of tools, footer.
- Side padding: `max(clamp(20px, 4vw, 72px), calc((100vw - 1640px) / 2))`. Content never grows
  wider than 1640px.
- Main area: two parts side by side, centred vertically, gap `clamp(32px, 5vw, 96px)`. They wrap
  to one column on narrow screens.
  - Left, up to 740px wide: headline, sentence, one line for each kind of player, two buttons, two
    lines of fine print. Gap `clamp(12px, 2.3vh, 24px)`.
  - Right: the picture. Every tool's picture takes the same place, so nothing moves when one
    follows another. Its height, `--panel-h` in `app/page.module.css`, is
    `clamp(282px, min(100vh - 228px, 66vw - 350px), 780px)`, its width 1.0773 of that.
- Item check, the first picture: the Keep panel at full height, 0.6764 of it wide, and behind it the
  Skip panel, 0.6038 wide, 14% lower, at the right edge, darkened with `brightness(.55)`. The other
  pictures are one part of a window each, as large as the place allows, with 10px corners and a thin
  line. All have a soft dark shadow, no coloured glow.
- Price check, the second picture: two panels in the same way, the listings of a unique (0.6008) in
  front of an exchange price.
- Row of tools: a hairline, then six names with a short text, and the link "See how they work". A
  name chooses its picture. The chosen one is gold, with a gold line on the hairline. Pause sits at
  its right end, above the link.
- Buttons are 54px tall with 11px corners (48px in windows up to 680px tall). The main button is
  solid gold; the secondary is an outline.

The page must fit without scrolling at 2000x1170, 1920x960, 1440x900, 1366x650 and 1280x600. These
sizes are automated tests in the plan.

## Layout on a phone (below 700px wide)

The owner's rule: on a phone the app itself is the main attraction, visible without scrolling, with
the download right under it.

![Phone, first screen](../design/screenshots/home-phone-390x844.png)

- Order: top bar, headline, sentence, the picture, the tools' names and Pause on one line that
  scrolls sideways, the chosen tool's text, the button, the fine print, the two kinds of player and
  the footer. The words that come after the picture are in the page twice, once for each layout, so
  the keyboard always follows what is on screen.
- On a touch phone the gold button is "Send the link to my PC", because the app runs on a computer;
  the two downloads are links under it (decision 61). In a narrow window on a computer the two
  download buttons stay.
- Top bar: 12px above, links at 14px with 20px between them.
- Headline: `clamp(30px, 8.6vw, 38px)`, 16px below the top bar.
- Picture: full width, cut to `clamp(150px, 27vh, 232px)` tall with an 8px radius and a fade over its
  last part. It shows the answer and the three numbers. The Skip panel is hidden. The other tools
  use their phone crops.
- Checked: at 390x844 and 360x780 the picture, the gold button and both downloads are on the first
  screen; at 375x667 the picture and the gold button are.

## Motion

- On load, the Keep panel rises 22px into place over 0.9s with `cubic-bezier(.16, 1, .3, 1)`; the
  Skip panel follows 0.14s later.
- The home page's picture moves on to the next tool every 8 seconds with a 0.45s fade (decision 55).
  The gold line on the chosen tool fills over that time. It waits while the pointer or the keyboard
  is on the picture or the names, and stops for good on Pause or when someone chooses a tool.
- The main button lifts 2px on hover over 0.2s, and darkens a little when pressed.
- The fold-outs on Download open and close in 0.25s where the browser can; when a link opens one, it
  is open at once.
- With reduced motion requested, none of this happens, and there is no Pause button.
- Nothing else moves. No scroll effects, no parallax. The clip on Features plays only when pressed.

## Pictures

- Every picture of the app is drawn by the app itself, from its design preview, with sample data:
  [`capture-panels.mjs`](../design/tools/capture-panels.mjs) makes the four answers,
  [`capture-features.mjs`](../design/tools/capture-features.mjs) the windows, and
  [`convert-pictures.mjs`](../design/tools/convert-pictures.mjs) the site's WebP files, downscaled
  only. The header of each says how to run it. The set on the site is from app version 0.10.0.
- The answers in the panels come from the app's own rules, so a sample can't say something the app
  would not; so do the stats ticked in the price check. The samples suit both games, except Craft,
  which says it is for Path of Exile 1, and the price check, which says its prices are from Path of
  Exile 2. Sample prices are always called examples or samples in the words beside them. The
  sample guide names no creator, and trade searches are in the Standard league.
- Each window has up to three versions: the whole window, which "Enlarge" also opens; one part of it,
  for places where the whole would be too small to read (`-crop`, `-wide`); and a tighter part
  for phones up to 520px wide (`-phone`).
  The price check's three pictures on Features have tighter phone versions too, up to 700px wide, because
  they load soon after the page opens (budget: 200 KB of pictures).
- Never show a picture larger than its file, up to a screen density of 2 on a computer and 3 on a
  phone. The browser tests check every picture at every width where it changes.
- The clip on Features (`public/media/check.mp4`, 15 seconds, no sound) is made with HyperFrames;
  its source and how to render it are in [`design/clip/`](../design/clip/README.md). Only its still
  loads until someone presses Play. While it plays the browser's controls stay away, because they
  would cover its words; a Pause button sits under it. Its caption says that the inventory is a
  mock-up, not the game.
- `public/og.png`, the picture shown when a link is shared, comes from
  [`render-og-image.mjs`](../design/tools/render-og-image.mjs). Render it again when the Keep panel
  changes.
- The older screens in `design/assets/` are not used.
- `design/assets/icon.png` is the app's icon, for the favicon.

## Words on the home page

Use these as written unless the app repository changes.

- Headline: "Follow your build guide while you play."
- Sentence: "A free app for Path of Exile 1 and 2. Hover an item in your inventory, press Ctrl+D, and
  see whether to keep it."
- "Following a guide? It shows which of the guide's stats the item has or lacks." and "Playing your own build? It shows what the item does to your DPS, life and EHP, worked out by Path of Building."
- Buttons: "Download for Windows", "Download for Linux"; on a touch phone "Send the link to my PC",
  with "Or open poessential.com on your Windows or Linux PC." under it.
- Fine print, line 1: "Free and open source · Version {version}, {date} · Is it allowed?"
- Fine print, line 2: "Windows may warn about the unsigned installer: what to click". After the
  Windows download is pressed: "If Windows warns you, click More info, then Run anyway. All the steps".
  On a touch phone this line is right under the two downloads, so the answer to a press is in view.
- Tools: Item check, "Keep, Maybe or Skip, and why." Price check, "What an item sells for. (Sample
  prices.)" Passive tree, "Your tree beside the guide's. (Sample tree.)" Guide gap, "What to fix
  first to match the guide." Patch impact, "What a game update changed for your build." Loot filter, "Highlights your
  build's bases and uniques."
- Footer: the Grinding Gear Games sentence, "MIT License", "Privacy and contact".

## The other two pages

Features and Download use the same colours, type, buttons, top bar and footer. They scroll. A new
page still needs a rendered mockup checked at 2000x1170 and 1440x900 and the owner's approval first.

- **Features.** First screen: heading, the way to the downloads and How it works on the left, the
  clip on the right under the warm light. Then a row of links to each section, the item check with
  the app's four answers and what each means, the price check and Patch impact across the page, and
  the other tools as alternating rows. On a computer the top bar stays in view on this page; on a phone the section
  links do.
- **Download.** The two buttons beside the heading, each with one line of details; after a press a
  line under them says what comes next; the install steps for each system; the three steps to a
  first item check, once for both; then "Good to know": eight fold-outs in two columns (one on a
  phone), closed at first, that open smoothly where the browser can. They hold the four answers (Is
  it allowed? Why does Windows warn? What does it do on my PC? Who makes it?), what Linux needs,
  updates, the optional "Check the file", the only place with checksums, and privacy and contact.
  What to click when Windows warns is never folded away. Words to click in another program are drawn
  as small outlined buttons, so they don't look like links.

## What was tried and rejected

So that nobody repeats it: a serif "field guide" look, colour bands for the four verdicts, a pale
"quiet" page, segment-display numbers, the app's small-caps lettering on a grey page with bordered
boxes, a glassy version with pill tabs and three coloured glows, and a version with an enlarged
blurry screenshot, numbers shown twice and three accent colours. The owner's words on each are
in `docs/decisions.md`.
