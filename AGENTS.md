# skill-forge-site instructions

These apply only to work in `more-than-code/skill-forge-site`, the public landing Site
(skillforgecloud.com). `README.md` holds the full facts; read it before changing the Site.

- Pull requests go into `dev`. `main` only fast-forwards from `dev`, and a push to `main` deploys production.
- Load the `landing-page` skill before any change to the Site's pages, header, footer or navigation, even a phone,
  layout or copy fix, and check the change against it. It is More Than Code's own skill (`more-than-code/landing-page`
  in SKF Cloud), on the Project's skill list there and not in `skill-forge.json`: this repository is public and
  `skf sync` cannot read an organization's skills. The public `landing-page` in the registry is an older version.
- Work items: Defect Drainer project "Skill Forge" (prj_04cbc9005cfa7d06). Every fix or feature starts from an item there.
- Gates: the list under "Merging into dev" below, in that order.
- Path map: `.github/path-gates.json` (Skill Forge core rule `gates`, skill `ci-gates`), read from the base by the product-kit
  `path-gates` action (pinned by SHA) as the first step of the CI job `full` (on the release PR, against `main`). Agent files (`AGENTS.md`,
  `CLAUDE.md`, `.claude/`, `skill-forge.json` and its lock, `design/`) skip every step; `README.md` skips `check` and `test`
  (the guard reads it); everything else runs every step. A tracked file in no group fails the job's coverage step: add it to a group.
- The Site is static: no client JavaScript on any page except `/skills` (`static/search.js`), `/docs` (Product Kit's `docs-nav.js`) and GoatCounter's
  `count.v5.js` (visit counting, every page, put there by `site-check count`; its hosts only in the CSP), no inline styles.
- English only. No CJK text on any page; the guard fails the build if one reaches the output.
- Built pages are checked by `site-check` from the shared kit `more-than-code/product-kit` (release `site-check/v0.3.1`, pinned in
  `package.json`; settings in `site-check.config.mjs`). It is frozen here: a bug or missing option is filed in the **Product Kit**
  Defect Drainer project. `tests/guard.build.mjs` holds only what is particular to this Site.
- The header, footer, way back, head tags, docs side navigation, video player and Updated date are the kit's `site` package (`site/v0.4.0`), frozen
  here in the same way: never a local copy or patch. `frame` in `site-check.config.mjs` checks them. Every docs page stands inside its `DocsNav`.
- Design tokens: edit `src/lib/tokens/tokens.json`, then regenerate `tokens.css` and run the token check (README).
  Never edit `tokens.css` by hand.
- `src/lib/catalog.json` and `static/showcase/` come from `pnpm catalog <skill-forge checkout>`: refresh them
  together, never edit them by hand. A skill's showcase is written in `showcase/<skill>/`: commit it, then refresh.
- Registry skills come from `skill-forge.json`; `.agents/skills/` copies are generated and git-ignored.

## Merging into dev

CI runs only on the release path: a pull request from `dev` into `main`, a push to `main` and a manual run
(`workflow_dispatch`), on GitHub-hosted runners (a public repo: never the shared self-hosted one). Pull requests into
`dev` run no CI and no check is required on `dev`, so the gates run on a machine before each merge.

- **Gates**: the ones the path map selects for the PR's changes against `origin/dev`, with the same map and
  kit action CI uses on a release (a change no group lets skip runs everything). From the repository root:
  ```sh
  git fetch origin dev && git merge origin/dev
  pin=$(grep -rhoE 'actions/path-gates@[0-9a-f]{40}' .github/workflows | head -n1 | cut -d@ -f2)
  gates=$(cd "$(mktemp -d)" && pwd -P)/path-gates.mjs   # pwd -P: through a symlink, v0.3.0 and older run nothing and exit 0
  curl -fsSL "https://raw.githubusercontent.com/more-than-code/product-kit/$pin/actions/path-gates/index.mjs" -o "$gates"
  node "$gates" run          # exit 0 only if every selected check passed
  ```
  `run` refuses a branch without the latest `origin/dev`, checks the map's coverage, picks the checks with the
  map from `origin/dev`, runs each one's `commands`, stops at the first failure and prints a table for the PR.
  A run that prints no table ran nothing: it is not a pass.
  When the branch changes a command it shows both versions and runs nothing: read the difference, then add
  `--accept-commands` and say so in the PR.
- Keep the map's `commands` and `ci.yml`'s steps the same: change both in the same PR.
- **Author:** before opening the PR, merge the latest `origin/dev` into the branch and run the gates there.
- **Merge:** an independent review thread, never the author, merges the PR into the latest `origin/dev` on its own machine,
  runs the gates there, and merges only if all of them pass. If `dev` moves before the merge, it merges the new `dev` in
  and runs the gates again. It never rebases a pushed branch.
- **Release:** the release PR (`dev` into `main`) runs CI once on the combined diff; `main` fast-forwards to `dev` once its
  `full` check is green. A red release run means a merge into `dev` skipped the gates: fix it on `dev` first, then release.
