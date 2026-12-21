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

Checks: `npm run lint` and `npm run typecheck`.

## Licence

MIT. See [LICENSE](LICENSE).

This product isn't affiliated with or endorsed by Grinding Gear Games in any way.
