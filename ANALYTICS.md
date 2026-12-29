# Analytics

The website counts visits with [Umami Cloud](https://umami.is) (free Hobby plan, account
`oreyard@suraniharsh.com`, US data region), and keeps its own copy of the same page views and events for
the admin panel ([below](#our-own-copy-for-the-admin-panel)). This file is the plan:
what we want to learn, what is counted for it, and how to read the numbers. Change the code and this
file together.

## What we want to learn

| Question | Where to look in Umami |
| --- | --- |
| How many people come, and is it growing? | Overview: visitors, visits; **Compare** with the previous period |
| Where do they come from (Google, Reddit, Discord, YouTube…)? | Overview: Referrers, Channels; **UTM** for links we post ourselves |
| Which pages bring people in, and which Learn guides are read? | Overview: Pages, Entry pages |
| Do visitors download? On which system? From which button? | Events: `download` (properties `system`, `button`); Goal "Downloaded" |
| How many click GitHub, and which GitHub link? | Events: `outbound` (properties `to`, `button`) |
| Which buttons and menu links are used? | Events: `click` (property `button`) |
| What leads to a download? | Funnel "Home to download", **Journey**, **Attribution** (last click) on `download` |
| Does the copy of the app on the home page help? | Events: `demo-task`, `demo-done`; compare downloads with and without it (Breakdown, filter Event) |
| What are people unsure about? | Events: `faq-open` (property `question`) |
| Do people read the home page and guides to the end? | Events: `scroll` (property `depth`), per page |
| Which links to us are broken? | Events: `not-found` (its page and referrer) |
| Which states and cities? | Location: Country, Region, City |
| Do Linux users get stuck after downloading? | Events: `copy` with `what = linux-run` |
| Is the site fast and working on every device? | **Performance** (Core Web Vitals) and **Errors** |
| Do invite links get used? | Pages: `/invite`; Events: `copy` with `what = invite-address` |
| Why do friends fail to join? | Events: `invite-help` by `problem` (never the address) |

## Events

Every event Umami records already has its page, referrer, country, state, city, browser, system and screen size, so
none of that goes in the details. Each detail counts against the free plan's **100,000 a month** (an
event with two details costs three), so there are few of them.

| Event | Fires when | Details | Code |
| --- | --- | --- | --- |
| `download` | A link to a file in a GitHub release is clicked | `system`: `windows`, `linux`, `mac` or `other`; `version`: like `0.1.6`; `file`: `appimage`, `deb`, `rpm` or `dmg`, when it's one of those (Umami only); `button` when it has a name | `components/site/count-links.tsx` |
| `outbound` | Any other link to another site is clicked | `to`: the site and the first two parts of the path, like `github.com/oreyard/oreyard`; `button` when it has a name | `components/site/count-links.tsx` |
| `click` | A named button or link inside the site is clicked | `button`: its name (below) | `components/site/count-links.tsx` |
| `demo-task` | A task in the copy of the app is done the first time | `task`: `chat`, `friend`, `backup`, `anywhere`, `stop` or `theme` | `components/site/try.tsx` |
| `demo-done` | All five tasks are done | none | `components/site/try.tsx` |
| `faq-open` | A question is opened | `question`: its text (first 120 characters) | `components/site/faq-accordion.tsx` |
| `copy` | A copy button is pressed | `what`: `linux-run` or `invite-address` | `components/site/copy-command.tsx` |
| `invite-help` | A friend opens one answer under "Can't join? What do you see?" on `/invite` | `problem`: `unknown-host`, `timed-out`, `not-on-list`, `version`, `verify-username` or `multiplayer-off` | `components/site/invite-help.tsx` |
| `invite-mods` | A friend downloads a modded world's mods on `/invite` | `kind`: `zip` (TLauncher and other launchers) or `mrpack` (Modrinth App, Prism) | `components/site/invite-mods.tsx` |
| `scroll` | A page is read down to 25, 50, 75 or 100 percent (once each per page visit; not on pages that fit the screen) | `depth`: `25`, `50`, `75` or `100` | `components/site/count-reading.tsx` |
| `not-found` | A page that doesn't exist is opened (its address is the event's page: a broken link) | none | `components/site/count-reading.tsx`, `app/not-found.tsx` |

### Button names

A click has one event, never two: a named GitHub button is an `outbound` event with a `button` detail.
Name a new button with a `data-track` attribute, lowercase words joined by `-`, and add it here.

| `button` | What it is |
| --- | --- |
| `hero-download` | The big green button at the top of the home page |
| `hero-github` | "Source on GitHub" at the top of the home page |
| `hero-release` | The version pill above the heading (opens the release notes) |
| `finale-download` | The green button at the bottom of the home page |
| `finale-other-systems` | "Other systems and every version" under it |
| `home-guide` | A guide card on the home page |
| `home-all-guides` | "All guides" on the home page |
| `home-compare` | A comparison link ("Using something else?") under the home page's guides |
| `windows-warning` | "Show me" under the Windows download button, to the help for Windows' warning |
| `mac-warning` | "Show me" under the Mac download button, to the help for macOS's first-open message |
| `home-all-questions` | "All questions" under the home page's FAQ |
| `faq-ask-github` | "GitHub" in "Ask on Discord or GitHub" beside the home page's FAQ |
| `faq-ask-discord` | "Discord" in the same line |
| `faq-page-ask-discord` | "Discord" at the top of the FAQ page |
| `guide-ask-discord` | "Discord" at the end of the guide |
| `footer-discord-pill` | The Discord pill beside Source in the footer |
| `nav <path>` | A link in the top bar, like `nav /learn` or `nav /download` (the Download button) |
| `footer <path or site>` | A link in the footer, like `footer /privacy` or `footer github.com` |

A download is counted when the link is clicked, which is the wish to download; GitHub's own download
counts (shown on the admin panel's App page) say how many files were really fetched.

## Never counted

- The part of an address after `#` (`data-exclude-hash`): an invite link keeps a friend's server address there.
- What anyone types, a name, an address, or anything copied. Event details are only fixed words from the table above.
- Browsers that send Do Not Track or Global Privacy Control.
- The admin panel (`/admin`): the page doesn't send (`oreyardBeforeSend` in `app/layout.tsx`), and the Worker drops
  anything that says it came from there.
- Local builds and previews: the tracker runs only at `oreyard.suraniharsh.com` (`data-domains`), and only
  when a website ID is set.
- Our own visits, once each of us runs this in the browser console on the site:
  `localStorage.setItem('umami.disabled', 1)` (undo with `localStorage.removeItem('umami.disabled')`).

No cookies are used. Umami turns the internet address into a country, state, city and a visitor number that changes
every month, and does not store the address; our own copy does the same (below). The privacy page says the same in
plain words: keep it true.

## How it is wired

- `worker/index.js`: the only code on Cloudflare. `/m/s.js` is Umami's script and `/m/api/send` passes
  events on to Umami Cloud (and keeps our copy, `worker/hits.js`), with the visitor's browser and internet address (`payload.ip`: Umami's servers are behind Cloudflare
  too, so without it they see the Worker's address: everyone one visitor, in the city of the Cloudflare building). Through the site's own address, blockers that stop every "analytics" address don't stop it,
  and the visitor's browser only talks to this site.
- `lib/analytics.ts`: settings, and `track()`, the only way the site sends an event.
- `app/layout.tsx`: the tracker tags. Speed (`data-performance`) and script errors (`data-errors`) are on.
- The website ID is in `lib/analytics.ts` (Umami Cloud account `oreyard@suraniharsh.com`, website "Oreyard");
  `UMAMI_WEBSITE_ID` at build time overrides it, and an empty value leaves the counter out.

## The visitor number (not Umami)

The footer's "You're visitor #N" (`components/site/visitor-number.tsx`) is our own count, not Umami's:
the first visit from a browser sends `POST /m/visitor`; the Worker adds one to a single number in the D1
database `oreyard-site-visits` (`worker/migrations/`) and answers it; the browser keeps it in
`localStorage` (`oreyard.visitor`) and never asks again. Only the site's own pages may ask (`Origin`), and
robot user agents get the number without adding to it. Clearing the browser's storage counts it again.
To read it: `npx wrangler d1 execute oreyard-site-visits --remote --command "SELECT total FROM visitors"`.

## Our own copy (for the admin panel)

Umami's free plan has no way to read its numbers back, so the Worker keeps its own copy of each page view
and event as it passes it on (`worker/hits.js`; tables in `worker/migrations/0002_hits.sql`, database
`oreyard-site-visits`). It's saved after the visitor's page has its answer, so it never slows a page down.

- **Kept, for each page view or event:** the time; the page, without anything after `?` or `#`, and its UTM
  words; the site the visitor came from (its name only, like `reddit.com`); country, state and city (from
  Cloudflare); browser, system, and phone / tablet / computer (worked out from the browser's text, which is then
  dropped); the browser's language; for an event, its name and only the details in the table above.
- **Never kept:** the internet address, the browser's text, anything after `#`, page titles, screen sizes, and the
  speed and error reports (those go to Umami only).
- **Telling visitors apart:** a code made from the internet address and the browser's text with a random salt. A
  new salt is made each month (India's) and the old one deleted, so the same browser has the same code within a
  month and can't be matched across months, by us or anyone. Hits less than 30 minutes apart are one visit,
  and every page of a visit keeps the site and UTM words its first page came with (so "from reddit.com"
  means the whole visit).
- **Not in it at all:** whatever Umami doesn't count (Do Not Track, Global Privacy Control, robots, the admin
  panel), events not in the table above (add a new one to `EVENTS` in `worker/hits.js` too: `npm test` checks
  that this file and the code list the same events and details), and more than 60 a minute from one address.
- **How long:** 13 months. Then, once a day at 01:40 India time, older days become totals (views, visitors,
  visits, events: in all, and per page, site, country, state, city, browser, system, device, language, UTM word,
  event, and each event detail like `download system=windows`, in the table `days`) and their hits are deleted.

It's read in the admin panel's Website pages (`/admin/website`): Overview, Realtime, Events, Visitors,
Pages, Sources, Places and Devices, each with the date picker and filters. They read the last 13 months;
the daily totals after that (from January 2028) aren't shown yet. Straight from the database:
`npx wrangler d1 execute oreyard-site-visits --remote --command "SELECT path, COUNT(*) FROM hits GROUP BY path"`.

Alerts (Goals and alerts in the panel) can send what this copy shows to its owner's phone through ntfy
(ntfy.sh unless another server is set). A message carries counts; an "each new one" alert also names, for
each new visit, page view or event, its country and the page or the event's details. Never the address,
the visitor code or anything about the browser.

The panel also has Funnels (the three above to start with, counted per visit: each step after the one
before, in the same visit) and Came back (of each day's new visitors, the share that came again 1–28 days
later; the visitor code changes monthly, so a return in the next month looks like someone new).

Channels on the Sources page are worked out from the site and UTM words (`CHANNEL` in `worker/website.js`):
Paid and Email from `utm_medium`, then AI (chatgpt.com, perplexity.ai, claude.ai, gemini.google.com…),
Search, Social (also `utm_medium` post, video, social…), Direct (no site, no UTM words), and Referral for the
rest.

## Set up in Umami

Done on 2026-12-14 in the account `oreyard@suraniharsh.com` (website "Oreyard"):

- **Goals:** "Downloaded" (event `download`), "Opened the download page" (page `/download`), "Finished the
  demo" (event `demo-done`), "Went to GitHub or another site" (event `outbound`).
- **Funnels** (60 minutes each; the admin panel has the same three): "Home page to download" (`/` → event `download`), "Guides to download"
  (`/learn*` → event `download`), "Download page to download" (`/download` → event `download`).
- **Segments:** "Came from GitHub" (referrer contains `github.com`), "Came from our posts (UTM)" (query
  contains `utm_source`). Pick one in the Filter of any report.
- **Cohort:** "Downloaded (last 30 days)": everyone who downloaded; use it in Retention and Breakdown.
- **Board** "Oreyard weekly" (Boards, top left): numbers, visitors chart, where visitors come from, events chart.

Still to add, by hand, once there is data (Umami's pickers list only events that have happened):

- On the board: "Event properties" for `download` → `system`, and for `click` → `button`.
- **Notes** (annotations) on the traffic chart for every release and every post we make (Reddit, Discord,
  YouTube), so a jump in the chart explains itself.

Your own visits: open the site once in each browser you use and run
`localStorage.setItem('umami.disabled', 1)` in its console; Umami then ignores that browser.

## Links we post (UTM)

Umami reads UTM words from any link to the site by itself (the **UTM** report, and the UTM filters). Add
them to every link we share ourselves, so posts can be told apart:
`https://oreyard.suraniharsh.com/?utm_source=reddit&utm_medium=post&utm_campaign=launch`.

| Word | Use | Values we use |
| --- | --- | --- |
| `utm_source` | Where the link was posted | `reddit`, `discord`, `youtube`, `github`, `x`, `app` |
| `utm_medium` | What kind of link | `post`, `comment`, `video`, `readme`, `profile`, `release-notes` |
| `utm_campaign` | Why we posted it | `launch`, `v0-1-6`, or the guide's name |

Short links (`public/_redirects`) do this for us and look clean: `/github` (`readme`), `/reddit` (`post`), `/youtube` (`video`), `/x` (`profile`).
Add a line there for a new place. `/discord` is not one of them: it opens the Discord invite.

Lowercase, words joined by `-`, the same words every time. Ad click IDs (`gclid`, `fbclid`…) are read too,
if we ever run ads. The **Attribution** report then shows which posts led to downloads.

## Limits of the free plan

100,000 events a month, 6 months of history, one website, no API, no email reports. If the site outgrows
it, the Pro plan (or Umami on our own server) keeps every event name above unchanged.
