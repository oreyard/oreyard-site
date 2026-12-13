# Analytics

The website counts visits with [Umami Cloud](https://umami.is) (free Hobby plan). This file is the plan:
what we want to learn, what is counted for it, and how to read the numbers. Change the code and this
file together.

## What we want to learn

| Question | Where to look in Umami |
| --- | --- |
| How many people come, and is it growing? | Overview: visitors, visits; **Compare** with the previous period |
| Where do they come from (Google, Reddit, Discord, YouTube…)? | Overview: Referrers, Channels; **UTM** for links we post ourselves |
| Which pages bring people in, and which Learn guides are read? | Overview: Pages, Entry pages |
| Do visitors download? On which system? | Events: `download`; Goal "Downloaded" |
| What leads to a download? | Funnel "Home to download", **Journey**, **Attribution** (last click) on `download` |
| Does the copy of the app on the home page help? | Events: `demo-task`, `demo-done`; compare downloads with and without it (Breakdown, filter Event) |
| What are people unsure about? | Events: `faq-open` (property `question`) |
| Do Linux users get stuck after downloading? | Events: `copy` with `what = linux-run` |
| Is the site fast and working on every device? | **Performance** (Core Web Vitals) and **Errors** |
| Do invite links get used? | Pages: `/invite`; Events: `copy` with `what = invite-address` |

## Events

Every event Umami records already has its page, referrer, country, browser, system and screen size, so
none of that goes in the details. Each detail counts against the free plan's **100,000 a month** (an
event with two details costs three), so there are few of them.

| Event | Fires when | Details | Code |
| --- | --- | --- | --- |
| `download` | A link to a file in a GitHub release is clicked | `system`: `windows`, `linux` or `other`; `version`: like `0.1.6` | `components/site/count-links.tsx` |
| `outbound` | Any other link to another site is clicked | `to`: the site and the first two parts of the path, like `github.com/oreyard/oreyard` | `components/site/count-links.tsx` |
| `demo-task` | A task in the copy of the app is done the first time | `task`: `chat`, `friend`, `backup`, `anywhere`, `stop` or `theme` | `components/site/try.tsx` |
| `demo-done` | All five tasks are done | none | `components/site/try.tsx` |
| `faq-open` | A question is opened | `question`: its text (first 120 characters) | `components/site/faq-accordion.tsx` |
| `copy` | A copy button is pressed | `what`: `linux-run` or `invite-address` | `components/site/copy-command.tsx` |

A download is counted when the link is clicked, which is the wish to download; GitHub's own download
counts (shown on `/stats`) say how many files were really fetched.

## Never counted

- The part of an address after `#` (`data-exclude-hash`): an invite link keeps a friend's server address there.
- What anyone types, a name, an address, or anything copied. Event details are only fixed words from the table above.
- Browsers that send Do Not Track or Global Privacy Control.
- Local builds and previews: the tracker runs only at `oreyard.suraniharsh.com` (`data-domains`), and only
  when a website ID is set.
- Our own visits, once each of us runs this in the browser console on the site:
  `localStorage.setItem('umami.disabled', 1)` (undo with `localStorage.removeItem('umami.disabled')`).

No cookies are used. Umami turns the internet address into a country and a visitor number that changes
every month, and does not store the address. The privacy page says the same in plain words: keep it true.

## How it is wired

- `worker/index.js`: the only code on Cloudflare. `/m/s.js` is Umami's script and `/m/api/send` passes
  events on to Umami Cloud, with the visitor's browser and internet address (for country and visitor
  number). Through the site's own address, blockers that stop every "analytics" address don't stop it,
  and the visitor's browser only talks to this site.
- `lib/analytics.ts`: settings, and `track()`, the only way the site sends an event.
- `app/layout.tsx`: the tracker tags. Speed (`data-performance`) and script errors (`data-errors`) are on.
- The website ID comes from `UMAMI_WEBSITE_ID` at build time, with the real one as the default.

## Set up in Umami (once)

- **Goal** "Downloaded": Triggered event `download`.
- **Goal** "Opened the download page": Viewed page `/download`.
- **Funnel** "Home to download" (window 60 minutes): `/` → `/download` → event `download`.
- **Funnel** "Guide to download": `/learn*` → event `download`.
- **Board** "Oreyard weekly": metrics bar, visitors chart, referrers table, pages table, events chart,
  goal "Downloaded", funnel "Home to download", world map.
- **Notes** (annotations) on the traffic chart for every release and every post we make (Reddit, Discord,
  YouTube), so a jump in the chart explains itself.

## Links we post

Add UTM words to links we share ourselves, so Umami can tell the posts apart:
`https://oreyard.suraniharsh.com/?utm_source=reddit&utm_medium=post&utm_campaign=launch`.
Use lowercase, and the same words every time (`reddit`, `discord`, `youtube`, `github`).

## Limits of the free plan

100,000 events a month, 6 months of history, one website, no API, no email reports. If the site outgrows
it, the Pro plan (or Umami on our own server) keeps every event name above unchanged.
