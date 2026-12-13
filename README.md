# Oreyard website

The website for [Oreyard](https://github.com/oreyard/oreyard), the app that runs a Minecraft world
for your friends on your own PC.

Built with Next.js, Tailwind CSS, [shadcn/ui](https://ui.shadcn.com) and [React Bits](https://reactbits.dev).
The site is exported as plain static files.

```sh
npm install
npm run dev      # http://localhost:3000
npm run build    # static site in out/
npm run lint
```

The download buttons read the newest release from GitHub when the site is built, so rebuild it after a
release.

## Where things are

- `app/`: the page, its layout and the global styles.
- `components/site/`: the page's sections (hero, how it works, features, download, FAQ…).
- `components/ui/`: shadcn/ui components.
- `components/*.tsx`: React Bits components.
- `public/shots/`: photos of the app. `public/art/`: the pixel land and the little people, drawn by the app's own code.

## Licences

Third-party code and its licences are listed in [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt).
React Bits components are under MIT + Commons Clause: they may be used as part of this site, but not sold
or shared on their own.
