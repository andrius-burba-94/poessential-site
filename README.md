# poessential-site

The website for [PoEssential](https://github.com/andrius-burba-94/PoEssential), the free desktop
app for Path of Exile 1 and 2 that helps you follow your build guide while you play.

The site is built with [Next.js](https://nextjs.org) and exported as plain static files. It has no
server code, no cookies and no tracking.

## Run it locally

You need Node.js 26 (see `.nvmrc`).

```sh
npm ci          # install the exact dependency versions from package-lock.json
npm run dev     # start a local development server
npm run build   # export the site as static files into out/
```

`npm run dev` and `npm run build` first read the latest app release from the GitHub API
(`scripts/release-data.ts`), so they need a network connection. If the release cannot be read or
fails its checks, they stop with a message saying why. Set `GITHUB_TOKEN` to raise GitHub's rate
limit.

After exporting, `npm run build` writes a Content-Security-Policy into every page
(`scripts/page-policy.ts`) and stops if a page has inline styles, inline event handlers or frames,
which that policy blocks. Don't run `next build` on its own: its pages have no policy.

Checks, as they run on every pull request:

```sh
npm run lint && npm run typecheck && npm test
npm run build                # the browser tests and Lighthouse use the built out/ folder
npx playwright install       # once, to download the test browsers
npm run test:e2e             # browser tests in Chromium, Firefox and WebKit
npx lhci autorun             # Lighthouse, median of 5 mobile runs, with the weight budgets
```

## Deploy

The `deploy` workflow (`.github/workflows/deploy.yml`) builds a commit of `main`, copies the files
to the web server and checks the live site. It is started by hand from the Actions tab, and by the
`update` workflow when the app has a new version. To roll
back, start it with the full SHA of an earlier commit on `main`, then revert the bad commit, or the
next deploy brings it back. A rollback builds the site again, with the app release of that day.

## Licence

MIT. See [LICENSE](LICENSE).

This product isn't affiliated with or endorsed by Grinding Gear Games in any way.
