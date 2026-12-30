# The clip on the Features page

Fifteen seconds, no sound: hover an item, press Ctrl+B, and the panel answers Keep; a second item gets
Skip. Made with [HyperFrames](https://hyperframes.heygen.com) (0.10.63), which turns `index.html` into
video frame by frame, so every render is the same.

The panels are the app's own, drawn by the app with sample data (`../tools/capture-panels.mjs`). The
item pictures are the ones the app shows, in a plain mock-up of the inventory; the page's caption says that
it is not the game (decision 59).

## Files not kept here

Put these in `assets/` before rendering:

| File | Where it comes from |
|---|---|
| `panels/keep.png`, `panels/skip.png` | `panel-keep.png` and `panel-skip.png` from `../tools/capture-panels.mjs` |
| `items/*.png` | The app's design preview on this PC, `http://127.0.0.1:5199/art/<path>`, saved as PNG. Paths: Amulets/Basetypes/LapisAmulet, Armours/Gloves/Basetypes/GlovesDexInt03, Armours/Helmets/Basetypes/HelmetInt05, Armours/BodyArmours/Uniques/TheCovenant, Belts/Basetypes/Belt09, Weapons/TwoHandWeapons/Bows/Basetypes/Bow06, Flasks/Basetypes/FlaskLife09, Rings/Basetypes/SapphireRing, Rings/Basetypes/PrismaticRing, Jewels/EmeraldJewel |
| `fonts/archivo-variable-latin.woff2` | `public/fonts/` |
| `gsap.min.js` | `dist/gsap.min.js` from the npm package `gsap@3.15.0`, the version `npx hyperframes init` links to |

## Render

```
npx hyperframes@0.10.63 check
npx hyperframes@0.10.63 render --fps 30 --quality delivery -o renders/master.mp4
ffmpeg -y -i renders/master.mp4 -an -c:v libx264 -profile:v high -pix_fmt yuv420p -preset veryslow -b:v 834k -pass 1 -f null -
ffmpeg -i renders/master.mp4 -an -c:v libx264 -profile:v high -pix_fmt yuv420p -preset veryslow -b:v 834k -pass 2 -movflags +faststart check.mp4
```

`check.mp4` goes to `public/media/`; keep it at about 1.6 MB. Its still is frame 100 of the master, where
the bottom left corner is empty for the Play button, as `public/images/clip-{480,731,960,1080,1462,1920}.webp`
(quality 86).

If the panel in the app changes, capture it again first: the words and numbers on screen must be the
app's. The clip's own words are in `index.html`.
