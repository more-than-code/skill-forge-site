# skill-forge-site instructions

These apply only to work in `more-than-code/skill-forge-site`, the public landing Site
(skillforgecloud.com). `README.md` holds the full facts; read it before changing the Site.

- Pull requests go into `dev`. `main` only fast-forwards from `dev`, and a push to `main` deploys production.
- Load the `landing-page` skill (declared in `skill-forge.json`) before any change to the Site's pages, header,
  footer or navigation, even a phone, layout or copy fix, and check the change against it.
- Work items: Defect Drainer project "Skill Forge" (prj_04cbc9005cfa7d06). Every fix or feature starts from an item there.
- Gates, in this order: `pnpm install --frozen-lockfile`, `pnpm check`, `pnpm test`, `pnpm build`, `pnpm guard`.
- Path map: `.github/path-gates.json` (Skill Forge core rule `gates`, skill `ci-gates`), read from the base by the product-kit
  `path-gates` action (pinned by SHA) as the first step of both CI jobs (`light` against the PR's base, `full` against `main`). Agent files (`AGENTS.md`,
  `CLAUDE.md`, `.claude/`, `skill-forge.json` and its lock, `design/`) skip every step; `README.md` skips `check` and `test`
  (the guard reads it); everything else runs every step. A tracked file in no group fails the jobs' coverage step: add it to a group.
  Before a change that touches the console flag, also run `CONSOLE_LIVE=1 pnpm build && pnpm guard`.
- The Site is static: no client JavaScript on any page except `/search` and `/skills` (`static/search.js`) and GoatCounter's
  `count.js` (visit counting, every page, its hosts only in the CSP), no inline styles.
- English only. No CJK text on any page; the guard fails the build if one reaches the output.
- Design tokens: edit `src/lib/tokens/tokens.json`, then regenerate `tokens.css` and run the token check (README).
  Never edit `tokens.css` by hand.
- `src/lib/catalog.json` and `static/showcase/` come from `pnpm catalog <skill-forge checkout>`: refresh them
  together, never edit them by hand.
- Registry skills come from `skill-forge.json`; `.agents/skills/` copies are generated and git-ignored.
