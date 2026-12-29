# Oreyard website

The website for [Oreyard](https://github.com/oreyard/oreyard), the free app that runs a Minecraft Java
server for your friends on your own PC. It lives at **https://oreyard.suraniharsh.com**.

**[Website](https://oreyard.suraniharsh.com) · [The app](https://github.com/oreyard/oreyard) · [Discord](https://discord.gg/vnRXtwZqG2)**

The hero is Oreyard's own window building itself round the pixel land, and inside it is a working copy of
the app to click around in. Below it: how it works, features, guides, questions and downloads.

Built with Next.js, Tailwind CSS, [shadcn/ui](https://ui.shadcn.com) and [React Bits](https://reactbits.dev).
The site is exported as plain static files (`out/`), so any static host can serve it.

```sh
npm install
npm run dev        # http://localhost:3000 (open it as localhost, not 127.0.0.1)
npm run build      # static site in out/
npm run lint
npm test           # the Worker's sign-in check and the admin panel's date ranges
npm run deploy     # builds and puts it online (Cloudflare; needs `npx wrangler login` once)
npm run indexnow   # after a deploy: tells Bing and others what changed
```

## Online

The site is a Cloudflare Worker that serves the built files (`wrangler.jsonc`), at
`oreyard.suraniharsh.com/*`. Its only code, `worker/index.js`, answers `/m/*`: the visit counter (Umami
Cloud, passed through the site's own address) and the footer's "You're visitor #N" (one number in the D1
database `oreyard-site-visits`, set up from `worker/migrations/`), see [ANALYTICS.md](ANALYTICS.md); and
`/admin/api/*`, the admin panel's data (below).
Short links we post (`/discord` opens the Discord invite; `/github`, `/reddit`, `/youtube`, `/x` add UTM
words) are in `public/_redirects`, and so is `/stats`, the old password page of the app's numbers, which now sends
people to the admin panel's App page. The same address also has Oreyard's stats Worker, which answers `/api/*` (the
app's anonymous numbers) with a more specific route: never add pages under that path here.
`npm run deploy` reads releases with your `gh` login's token, so GitHub's limit doesn't empty the version numbers.
**It deploys by itself** (`.github/workflows/deploy.yml`): on every merge to main, and every 30 minutes if anything the site shows
changed on GitHub (a release, its notes, the app's main for the changelog's Unreleased). It needs the repo secret
`CLOUDFLARE_API_TOKEN` (Cloudflare's "Edit Cloudflare Workers" template). Actions → deploy → Run workflow deploys by hand.
By hand from this PC: `npm run deploy`. `npm run deploy` first empties Next.js's fetch cache (`.next/cache/fetch-cache`), which would otherwise keep GitHub's old answer and show the version before.

## Pages

| Page | What it is |
|---|---|
| `/` | Home: the app copy, how it works, features, guides, questions |
| `/download` | Windows, Mac and Linux downloads, what a PC needs, the command line, every version |
| `/learn` | Guides about Minecraft servers (one page each, from `content/learn/`) |
| `/guide` | How to use Oreyard, from installing to closing it |
| `/faq` | Every question and answer |
| `/changelog` | Release notes, read from GitHub (also as RSS at `/changelog/feed.xml`) |
| `/privacy` | What the site and the app send, and what they never send |
| `/invite` | Shows a friend how to join a world (kept out of search) |
| `/admin` | The private admin panel (see below) |

## Admin panel

`/admin` is a private panel for the app's and the website's numbers, goals and alerts. It is being built in steps;
the plan is "Oreyard Admin v1". The pages are plain files with no numbers in them; their data comes from
`/admin/api/*` in the Worker (`worker/admin.js`).

**Who can open it.** Cloudflare Access (Zero Trust, free up to 50 people) stands in front of `oreyard.suraniharsh.com/admin`
and lets in only the emails its policy lists, with a one-time code. The Worker checks Access's signed token again on
every `/admin/api` request (`worker/access.js`): it must be from our team (`ACCESS_TEAM`), for our Access app
(`ACCESS_AUD`), not expired, and for an email in `ADMIN_EMAILS`. With any of the three missing, nobody gets in.
`ACCESS_TEAM` and `ACCESS_AUD` are in `wrangler.jsonc`; `ADMIN_EMAILS` is a secret (`npx wrangler secret put ADMIN_EMAILS`,
comma-separated). To let someone in, add their email in both places.

**The app's numbers.** The App page asks `/admin/api/app`, and the Worker asks the app's counter (the Worker
`oreyard-website`, its `AppNumbers` entrypoint) through the service binding `COUNTER`: a private link with no address
on the internet. Nothing is copied here. Deploy the counter first whenever that entrypoint changes. The page has no
"Last 24 hours": the counter keeps whole days (India's).

**Locally.** `npm run build`, then `npx wrangler dev --port 8790` serves the built site with the Worker. A file
`.dev.vars` (never committed, never uploaded) with `ADMIN_DEV_EMAIL=you@example.com` stands in for the sign-in, on
localhost only. For the App page's numbers, run the counter in the same process, from its folder next to this one:
`npx wrangler dev -c wrangler.jsonc -c ../oreyard-website/wrangler.jsonc --port 8790`. `npm run dev` shows the pages
without any data.

**The website's numbers.** As the Worker passes each page view and event to Umami, it keeps its own copy in the
D1 database `oreyard-site-visits` (`worker/hits.js`): what is kept and what never is, in `ANALYTICS.md`. A new
migration there needs `npx wrangler d1 migrations apply oreyard-site-visits --remote` before the deploy.
The Website pages ask `/admin/api/website/*` (`worker/website.js`), which counts that copy with SQL for the
range and filters each page sends (`f=country:is:IN`, `match=any`, `tz` = the browser's minutes from UTC).
D1's free plan counts rows read, so a page asks again only every minute (Realtime: every 10 s) and never
while its tab is hidden. To try them locally with made-up visits: apply the migrations with `--local`, load
some rows into `hits`, `npm run build`, then `npx wrangler dev --port 8790`.

**Goals and funnels** are kept in the same database (tables `goals` and `funnels`, `worker/goals.js`,
`worker/funnels.js`) and made, changed and deleted in the panel: Goals and alerts, and Website › Funnels.
A goal counts one of the app's numbers (from the counter) or the site's over the last few days, against a
target and an optional date; Home shows them with what's on right now and the last 7 days. Saving needs the
panel's own origin (the Worker checks it) as well as the sign-in.

**Alerts** send messages to a phone through [ntfy](https://ntfy.sh). Rules (Goals and alerts) say what to watch
(any of the app's or the site's numbers, over a time, narrowed by the site's filters), when to send (reaches a
number, above or below one, against usual, each new one, or a summary on a schedule), the message (fill-ins like
`{value}`, ntfy's priority, tags, tap link and up to 3 buttons) and where to; destinations are ntfy topics
(Settings). Tables `rules`, `destinations` and `sent` (`worker/migrations/0004_alerts.sql`); rules and their checks
in `worker/rules.js`, the watching and sending in `worker/alerts.js`, the panel's side in `worker/alert-api.js`.
- The Worker's one cron runs every 5 minutes: it checks every rule that's on (nothing at all while there's no
  destination), sends, and writes every message in `sent`, with the numbers behind it. A failed send is tried
  once more at the next check; at most 50 messages a day go out (ntfy.sh allows 250). The 01:40 India run also
  tidies old hits.
- Before anything is sent: a pause (Pause all), the rule's snooze, its own limits (so many an hour or a day, a
  cool-down) and the daily cap; what's held back is written down. Quiet hours (Settings, or a rule's own) hold
  a message until they end; then what they held goes out together, one message per destination. Urgent ones
  can come anyway. Schedules and quiet hours follow the time zone in Settings; days are still India's.
- **GitHub news:** `POST /m/hook` keeps a failed run or a new release when it's signed with the secret
  `HOOK_SECRET` (HMAC-SHA256 of `<time>.<body>`, headers `x-oreyard-time` and `x-oreyard-signature: sha256=…`,
  at most 5 minutes old, each once; `worker/hook.js`). The `notify` workflow in each repo sends them, signed with
  the organisation secret `OREYARD_HOOK_SECRET` (the same value; shared with oreyard, oreyard-core and this repo); for the site, when `deploy` fails, and only
  the first failure in a row. Two ready-made rules watch them.
- Topics work like passwords: kept in D1, shown masked, never sent back to the panel whole.
- ntfy.sh works without an account. With one, its access token goes in the secret `NTFY_TOKEN`
  (`npx wrangler secret put NTFY_TOKEN`); it's only ever sent to ntfy.sh.
- Messages and news older than 13 months are deleted in the 01:40 India run.
- Locally: `npx wrangler dev … --test-scheduled --var HOOK_SECRET:<anything>`, then `curl "http://localhost:8790/cdn-cgi/handler/scheduled?cron=*/5+*+*+*+*"`
  runs a check; a destination may use `http://localhost:<port>` as its server there.

The panel is never counted by Umami, never in search (`noindex`, `robots.txt`), and has no cookies of its own
(Access sets its own sign-in cookie for `/admin` only).

## Release data

Versions, downloads and release notes are read live from GitHub's API when the site is built. Nothing is
kept in the repo. Rebuild after every release. GitHub allows 60 requests an hour without a token; set
`GITHUB_TOKEN` (read-only, no scopes needed) in the build environment to avoid running out.

## Search

- `lib/seo.ts`: titles, descriptions, canonical links and share data for each page (`pageMeta`), and the
  structured data (JSON-LD) Google and others read: the app, the organisation, FAQs, articles, breadcrumbs.
- `lib/site.ts`: every address the site links to (GitHub, the Discord invite…), in one place.
- `lib/facts.ts`: plain facts about Oreyard, used by `/llms.txt` and `/llms-full.txt`. Keep them true to the
  latest release.
- `app/og/[name]/`: the share picture of each page (`/og/<page>.png`, 1200×630), drawn when the site is built.
- `app/sitemap.ts`, `app/robots.ts`, `app/manifest.ts`, `public/.well-known/security.txt`, `public/_headers`.
- Google Search Console trusts the DNS record of suraniharsh.com. Bing's code is in `app/layout.tsx` (an env var
  `BING_SITE_VERIFICATION` can replace it). The sitemap is submitted to both.

### Writing a guide

Add a Markdown file to `content/learn/`. Its name is the page's address. It starts with:

```md
---
title: How much RAM does a Minecraft server need?
description: One or two sentences, about 150 characters, shown in search results.
short: RAM for a server
keywords: minecraft server ram, how much ram for minecraft server
updated: 2026-12-14
---
```

Add `lang: hi` for a guide in Hindi. Start with a short paragraph that answers the question. A
`## Questions` section at the end (each question a `###` heading) becomes FAQ data for search engines. Then
add the guide to a group in `lib/learn.ts`.

## Where things are

- `app/`: the pages, their layout and the global styles.
- `components/site/`: the sections (hero, how it works, features, download, FAQ…).
- `components/site/app/`: the working copy of Oreyard inside the hero.
- `components/ui/`: shadcn/ui components. `components/*.tsx`: React Bits components.
- `app/admin/`, `components/admin/`, `lib/admin/`: the admin panel. `worker/`: the Worker (with its tests).
- `content/learn/`: the guides. `lib/`: site details, releases, guides, search data.
- `public/shots/`: photos of the app. `public/art/`: the pixel land and the little people, drawn by the app's own code.
- `assets/`: pictures used only while building (the share picture background).

## Licences

Third-party code and its licences are listed in [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt).
React Bits components are under MIT + Commons Clause: they may be used as part of this site, but not sold
or shared on their own.
