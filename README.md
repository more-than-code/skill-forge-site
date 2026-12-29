# Skill Forge site

The public landing site, at the root domain (`skillforgecloud.com`, with `www.skillforgecloud.com` redirecting to it): the home page, the public skill catalog (`/skills`, one page per skill
and per tag), the docs page (`/docs`: the basics, and links to the documentation on GitHub; its cloud sessions section is the short form of
skill-forge's `docs/HARNESS.md`), a privacy page (`/privacy`), a 404 page, `robots.txt`, `sitemap.xml` and `llms.txt`, plus a short `llms.txt` per skill (`/skills/<name>/llms.txt`). Visitors browse without
signing in; using the platform means signing in to the console, a separate app at `console.skillforgecloud.com`.
The site is static, on Cloudflare Pages (project `skill-forge-site`), built from this public repo,
which releases at its own pace, apart from the private platform repo (API and console).
Pull requests go into `dev`.

## How it is built

- SvelteKit 2 with `@sveltejs/adapter-static` (`strict: true`). `src/routes/+layout.js` sets
  `prerender = true`, `csr = false` and `trailingSlash = 'never'`, so every page is HTML written at
  build time. `site-check prune` (Product Kit, see Commands) deletes the `.js`, `__data.json` and `version.json`
  files SvelteKit still emits, except `search.js` and `docs-nav.js` (below).
- The frame of every page is Product Kit's `site` package (`@more-than-code/product-kit-site`, pinned in `package.json`): header, footer,
  way back, head tags, the docs side navigation, the home page's film and the footer's Updated date. Its look is the `--site-*`
  values in `src/app.css`. It is frozen here: a gap goes to the Product Kit project in Defect Drainer.
- `/docs` stands inside the package's `DocsNav`: a bar on the left from 1024 px, "On this page" under the header below that. It works without
  JavaScript; one small script, `docs-nav.js` (served by `src/routes/docs-nav.js`), marks the section being read. A new section needs an `id`
  on its `h2` and an entry in the page's `sections`; the guard compares them.
- Search is the other script: `/skills` loads `static/search.js`, which fetches
  `/search-index.json` (prerendered by `src/routes/search-index.json/+server.js`: every skill, tag and
  group plus the main pages) and lists matches in the browser as you type, building results with
  `textContent` only, into `src/lib/SearchResults.svelte`. No other page loads a script of the Site's own. Without it,
  the form stays hidden and the page's groups and tags list every skill. The old `/search` address redirects to
  `/skills` with its query (`static/_redirects`). The
  CSP allows `script-src 'self'` and `connect-src 'self'` for it, and `form-action 'self'` for the
  search form.
- Visits are counted with [GoatCounter](https://www.goatcounter.com) (site code `skillforge`):
  after the build, `site-check count` (Product Kit, see Commands) puts its script,
  `https://gc.zgo.at/count.v5.js`, on every page and `404.html`, pinned by its hash, so the browser refuses
  any other file. The code is `goatcounter` in `site-check.config.mjs`. It sends each visit's address with its
  query, page title, referrer, screen size and an automated-browser flag to `https://skillforge.goatcounter.com/count`. It sets no cookie.
  This is the one third-party script: the CSP allows
  `https://gc.zgo.at` in `script-src` and the count host in `connect-src` and `img-src`, and nothing
  else outside the Site. Preview hosts count too.
- `kit.paths.relative = false`, so `404.html` loads its CSS at any depth. Pages serves `404.html`
  with status 404 for every unknown path.
- Design tokens: `src/lib/tokens/tokens.json` is the source of truth (the `ui-design-tokens` skill's
  structure and role names). Colour values are derived with the `brand-palette-roles` skill from the
  brand mark (`static/favicon.svg`, copied from skill-forge `docs/brand/logo/mark.svg`; primary
  `#F97316`, secondary `#1E293B`). `src/lib/tokens/tokens.css` is generated; never edit it by hand.
  After changing `tokens.json`, from `src/lib/tokens/`: `node scripts/tokens.mjs css > tokens.css`, then
  `node scripts/tokens.mjs check` (0 WCAG failures required; APCA lines are advisory). `src/app.css` and
  the components use tokens only. Dark mode follows the system through `light-dark()`; there is no theme
  switch (pages other than `/skills` run no JavaScript of their own).
- Link previews: every page's `Head.svelte` names one image, `https://skillforgecloud.com/og.png`
  (`static/og.png`, 1200x630 PNG), in `og:image` and `twitter:image`, with a `summary_large_image` card,
  so X, Slack and others show the brand instead of a placeholder. Its source is `design/og-image.svg`
  (the brand mark and Inter text). After editing it, render it at exactly 1200x630 to `static/og.png`
  (for example a Playwright screenshot of the SVG at deviceScaleFactor 1) and commit both.
- Addresses are in `src/lib/links.ts`: the site at `https://skillforgecloud.com`, sign-in at
  the console's home page, `https://console.skillforgecloud.com/`.

## The catalog snapshot

The build never fetches anything. It reads `src/lib/catalog.json`, a committed snapshot of the skills in
SKF Cloud's public catalog, official and third-party (live ones only), with version, tags, description,
file list and dates, plus the counts of the other artifacts in `more-than-code/skill-forge`.
Every number on the site is computed from it; there are no live usage or evaluation figures yet.

The catalog page groups skills by purpose. `src/lib/groups.js` holds the groups (each with an icon in
`src/lib/GroupIcon.svelte`) and, for every skill, its group and a one-line summary written for
visitors; the full `description` stays on the skill's page. `pnpm test` fails when a skill in the
snapshot has no entry, so a refresh that adds a skill must place it.

Refresh it with a clean skill-forge checkout at `main`, which gives those counts:

```bash
pnpm catalog ../path/to/skill-forge
```

Skills come from `GET https://ingest.skillforgecloud.com/catalog/v1/skills` (no token; skill-forge issue #190,
skill-forge-cloud issue #163). An official skill's description is its whole `SKILL.md` description, from the text
SKF Cloud stores (`/<namespace>/<skill>/<version>` under that address), and the refresh stops when the text does
not match the catalog's hash. A third-party copy still in the checkout's `inventory/` is read from there and wins
its name, as the installer does; official skills in the checkout are ignored. A skill added since namespaces has a full
name, `<GitHub owner>/<skill>` (skill-forge-cloud issue #122): that name is its page's address
(`/skills/<owner>/<skill>`) and its key in `groups.js`. Each row comes with its author, licence, tags, summary
(as the description), files and short `requires`; a `requires` too long for the chip is left out with a
warning. Each such skill carries `source` (`repo`, `commit`): its files are linked, and its `llms.txt` points
agents at them, in its GitHub repository at the catalog's pinned commit, and the guard allows
exactly those repositories and commits. Its dates come from that repository's history at that commit: the script
clones each repository without file contents (git, so `HTTPS_PROXY` applies) and runs the same
`skillDates`. An official version published in SKF Cloud itself has no commit in the catalog: its links and dates come from
[skill-forge-skills](https://github.com/more-than-code/skill-forge-skills), the public copy a daily job fills, and the
refresh stops until that copy holds exactly the version's files. `--cloud <url>` reads another catalog.

It also reads each official skill's optional showcase, `showcase/<skill>/showcase.json` in this repository (its
fields are in skill-forge's `docs/SHOWCASE.md`), as committed at HEAD, so commit a changed showcase before the
refresh. It checks it, stores it in the snapshot and copies the images it names to
`static/showcase/<skill>/`. A skill with a showcase gets four extra sections on its page (value, how it
works, workflow, see it in action); the diagram and colour swatches are drawn from the data with the
shared diagram classes, so they follow the tokens and need no inline styles.

Showcase files are read from the commit (`git cat-file`), never through the worktree, so a link cannot
pull in another file; images must be real PNG, JPEG or WebP under 512 KB. `static/showcase/` is generated:
commit it together with `catalog.json` (a test checks they match). The script replaces it only after
every showcase has passed, so a failed refresh leaves both as they were.

The site is in English. Inline CJK terms in a skill's description (for example "主色 primary") are
dropped from the snapshot (`englishOnly` in `scripts/catalog-lib.mjs`), and the snapshot fails if any
other CJK text is left; showcase text must be English. The guard fails the build if a CJK character
reaches any built page or text file.

Each skill also gets two dates, shown on its page and in the catalog's "Recently added or updated"
list (`skillDates` in `scripts/catalog-lib.mjs`). Every file is followed across renames:
- `added`: the earliest commit that created its `SKILL.md`;
- `updated`: the latest commit that changed the content of any of its files. A pure rename (git's
  R100, such as the June 2026 inventory reorganisation) is not a change; with no change since it
  was added, `updated` equals `added` and the page shows only "Added".

Both are the minimum and maximum over committer dates, since those need not grow along history. The
script needs full history, so it refuses a shallow clone (`git fetch --unshallow` first). The
footer's "Updated" date is the last commit that changed `src/` or `static/` (Product Kit's `siteUpdated`). It needs the
full history too: in a shallow clone, as on Cloudflare Pages, it fetches the rest from GitHub, and the build fails when it can't. Every date on the Site is shown as a calendar day
in UTC.

The script refuses a dirty checkout and rejects names, versions or tags outside the registry's
patterns. Skill and file links point at the snapshot's commit, so they always match the page.

## Home page sections

The home page's section ranking (the `landing-page` skill, doctrine 4), in page order after the
hero. The id is the section's `aria-labelledby` anchor; rank is the visitor path it serves (1 browse
skills, 2 set up with your agent, 3 see how it works, 4 compare and decide, 5 background); weight is
how it is shown. `site-check.config.mjs` reads the ids from this table, and `pnpm guard` fails when the built home page's
sections differ from it, in order or membership.
Change this table in the same PR as the page, with the owner's OK for a new rank.

| Section id | Question it answers | Rank | Weight |
|---|---|---|---|
| `value` | What does my team get? | 3 | cards under the hero |
| `loop` | How does a skill go from my workflow to every project and back? | 3 | one row per step |
| `agents` | How do I use it from my coding agent? | 2 | highlight panel: a short text, a simple diagram (`WhereDiagram.svelte`) and the request for access, once the console is live, and a button to `/docs`, where the hero secondary button and the header link go too |
| `proof` | Do its makers use it themselves? | 5 | plain |
| `compare` | How does it compare with other skill tools? | 4 | compact table, full table behind an expander |
| `start` | How do I begin? | 1 | closing band, repeats the primary action |

The home page says what a team gets, at a glance. The header links `/docs`
(`src/routes/docs`): install, the agent guide and links. Details stay in skill-forge's own docs on GitHub, never copied here.

## Privacy page

`/privacy` says what a visit records, linked from every footer. Joe approves its wording. Change it in the same PR as
anything that changes what a visit sends (a script, the CSP, the host). What its lines rest on:

- What the browser sends: GoatCounter's `count.v5.js` (path, title, referrer, screen width, height and pixel ratio, automated-browser flag,
  query). Read that version's file, not `count.js`, which sends less. GoatCounter stores only the screen width (`memstore.go`).
- Browser, operating system, country, and region for the US, Russia and China: GoatCounter's default settings
  (`settings.go`). Check the page against the site's own settings when they change.
- "Less than a day": GoatCounter's session store holds the IP address and browser string for 8 hours after the last
  visit, and its request limiter for up to about 18. Never write that IP addresses are not stored: the session store is
  saved to its database when its server stops, and deleted at the next start.

## Header record

Every page's header is Product Kit's `SiteHeader`, set in `src/routes/+layout.svelte`: the family Site header of the `landing-page`
skill's `HEADER.md` (doctrine 12). `site-check` compares the built header on every page with `frame` in
`site-check.config.mjs`. A change to the header changes this record in the same PR, with the owner's OK for a new or
removed page link.

| Field | Value |
|---|---|
| Product name (brand) | Skill Forge Cloud |
| Short name, and its width ranges | SKF Cloud, below 360 px |
| `GitHub` word hidden in the row | nowhere |
| Open-source part (GitHub label) | Skill Forge |
| Main product repo | `https://github.com/more-than-code/skill-forge` |
| Page links, in order | Skills, Docs |
| Sign in | `https://console.skillforgecloud.com/`, behind `CONSOLE_LIVE` |
| Row | 64 px plus a 1 px bottom line (65 px measured); one row above 640 px, sticky at or below |
| Exceptions to HEADER.md | each page link has an icon (Product Kit `site/v0.4.0`, the same on every family Site) |

## Gate flags

Build-time environment variables, `0` (default) or `1`; anything else fails the build. A gated
claim is absent from the output while its flag is off, so the site says only what is live.

| Flag | Turns on | Set to 1 when |
|---|---|---|
| `CONSOLE_LIVE` | Sign in (header), the diagram and the request for access in "Use it from your coding agent", Evaluate as live (no Coming label), its row in the comparison and its part of `/docs`, the hero's video (`static/video/`), and the MCP connect card and its `llms.txt` section | the console accepts sign-ins. While it accepts only invited GitHub accounts, the home page, `/docs` and `llms.txt` say "by invitation" and link the console's request form (`ACCESS_URL` in `src/lib/links.ts`) |

## The hero's video

Product Kit's `PitchVideo` shows the cover, the film's own first frame (`VIDEO` in `src/lib/links.ts`), with the play sign and the length on it.
A press anywhere on it opens `/video/player` in a frame, and the film plays at once, in every browser, with no JavaScript; nothing of the film loads
before that. That page is `src/routes/video/player`, and its own block in `static/_headers` lets the Site frame it. It stays out of
`sitemap.xml` and says `noindex`.

Browsers and Cloudflare keep a video file for hours: give a changed video a new file name, and make its cover from
its first frame again. Keep the old files: other sites play them from here (`pitch-voice.mp4`, `pitch-voice-2.mp4`). The voiceover is synthesized
with Kokoro (open weights, Apache 2.0); the music and effects are our own.

## Commands

```bash
pnpm install --frozen-lockfile
pnpm check   # svelte-check, warnings fail
pnpm test    # catalog parser and validation, and the committed snapshot
pnpm build   # vite build + site-check prune and count -> build/
pnpm guard   # site-check, then tests/guard.build.mjs, over build/
```

`pnpm dev` and `pnpm preview` use `127.0.0.1:5200`. Local preview does not apply `_headers`.

`guard` runs two checks over `build/`.

**site-check**, More Than Code's shared check for landing pages (`site-check/v0.3.1` of
[product-kit](https://github.com/more-than-code/product-kit/tree/main/site-check), pinned in `package.json`), with this
Site's settings in `site-check.config.mjs`. It fails on a script the settings do not list (only `search.js` on `/skills` and `docs-nav.js` on `/docs`), a page without
GoatCounter's script or a CSP that would stop it, an absolute address outside `urls` (the Site's hosts, the registry and
the Site's own repo, the MCP server, the comparison's sources, the sister products' home pages, and each catalog
skill's repository at its pinned commit), a link or `#section` that is not built, missing or wrong link-preview tags or picture,
a header, footer, way back or video that differs from `frame` in the settings (the 404 page too, when it has them), home page sections out of
the table's order, and a missing or wrong `robots.txt`, `sitemap.xml` (exactly the built pages), `llms.txt` or `404.html`. A new address or
script goes in the settings. A bug or a missing option goes to the Product Kit project in Defect Drainer, never a local patch.

**`tests/guard.build.mjs`**, what is particular to this Site: `search.js` has the elements it fills and never parses markup; the search index lists every skill; a page for every skill and tag; `_headers` present, and `_redirects` with its two rules (the old `/search` and `/harness` addresses), with no link left to either; no
robots meta; no inline styles (the CSP in `_headers` allows only `style-src 'self'`); `llms.txt` lists every skill; Sign in (one, in the header), the request for access and Evaluate as live, with the hero's video, only with `CONSOLE_LIVE=1`, Sign in pointing at the console; the home page's sections match the Home page sections table above; the hero has one primary action (Browse skills) and one secondary button (to the agent guide); the CSP allows only GoatCounter's script and count hosts beyond the Site; the agent prompt is the same on `/docs` and in `llms.txt`, every skill page's Use it box (under the summary) carries its Try it once prompt and Keep it in your repo commands and its `llms.txt` says the same and links the skill's files at the snapshot commit, and the MCP server URL (`MCP_URL` in `src/lib/links.ts`) appears on `/docs` and `llms.txt` only with `CONSOLE_LIVE=1`. The docs page is linked from the header, and its line on usage shows only with `CONSOLE_LIVE=1`. CI runs build and guard with the flag off and on.

## Deploy

Cloudflare Pages builds this public repo through its Git integration: a push to `main` deploys
production, a push to `dev` deploys a preview. Nobody holds a deploy token. CI
(`.github/workflows/ci.yml`, one job `full`, GitHub-hosted runners) runs only on the release path: a pull request from `dev` into `main`, a push to `main` and a manual run. Pull requests into `dev` run no CI; the reviewer runs the gates before each merge (AGENTS.md, "Merging into dev"). CI never deploys.
The job first picks its steps from the changed paths (`.github/path-gates.json`, see AGENTS.md), always reporting one result;
Pages runs the build and the guard too, so a build that fails the guard is never published.

Pages project settings (set by the maintainer in the Cloudflare dashboard):

| Setting | Value |
|---|---|
| Project | `skill-forge-site`, connected to `more-than-code/skill-forge-site` |
| Production branch | `main` |
| Preview branches | custom: include `dev` only (pull requests and other branches are not built) |
| Build command | `pnpm build && pnpm guard` (Pages runs `pnpm install` first, detected from `pnpm-lock.yaml`) |
| Build output directory | `build` |
| Root directory | `/` |
| Environment variables (production and preview) | `CONSOLE_LIVE=0`, `PNPM_VERSION=10.28.0`, `NODE_VERSION=22` |

The variables are flags and tool versions only: never put a secret in them, since every build of this public repo can read them. `.node-version` also pins Node 22. Set `CONSOLE_LIVE=1` in the production variables, then
redeploy, only once the console accepts sign-ins.

## Release path

| Branch | How it moves | Required (GitHub ruleset) |
|---|---|---|
| `dev` | pull requests only, merged by a reviewer after the gates pass on its machine | no check |
| `main` | fast-forward from `dev`, no merge commits | the `full` check on that commit, from the release PR (`dev` into `main`): install, check, test, build and guard, then build and guard with `CONSOLE_LIVE=1` |

Both branches block force pushes and deletion. A push to `main` deploys production.

## Domains

The site is the root domain, `skillforgecloud.com`; the console is `console.skillforgecloud.com`.

1. `src/lib/links.ts` holds `SITE_URL` and `SIGN_IN_URL`; `site-check.config.mjs` allows only these hosts.
2. The Pages project has `skillforgecloud.com` and `www.skillforgecloud.com` as custom domains.
3. `www.skillforgecloud.com` redirects to `https://skillforgecloud.com` (301, path and query kept) with a Cloudflare
   redirect rule on the zone. Pages' `_redirects` matches paths only, not hosts, so it
   holds only the two moved pages. Canonical URLs already name the root domain, so `www` is never indexed as a
   separate site.
4. `console.skillforgecloud.com` (later) points at the console's host (Deploybot), not at Pages.

`_headers` adds `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, a strict Content-Security-Policy and a Permissions-Policy everywhere,
and `X-Robots-Tag: noindex` on `pages.dev` hosts and a direct `/404`, so previews are never indexed.

## Third-party code

- The header's GitHub mark (Octicons, MIT licence, Copyright (c) GitHub Inc.) and its link icons (Lucide, ISC licence) come with Product Kit's `site` package.
- Explainer icons come from [Lucide](https://lucide.dev) (`@lucide/svelte`, pinned in `package.json`), under the ISC licence, Copyright (c) Lucide Icons and Contributors. They are drawn into the static pages at build time; no Lucide script reaches the browser.
