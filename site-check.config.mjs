// Settings for Product Kit's site-check, which checks the built pages in build/ (`pnpm guard`) and deletes
// the browser code SvelteKit builds (`pnpm build`). What it checks: README.md, "Commands".
import { readFileSync } from 'node:fs';

const { skills } = JSON.parse(readFileSync(new URL('./src/lib/catalog.json', import.meta.url), 'utf8'));

/** @type {import('@more-than-code/product-kit-site-check').Settings} */
export default {
	origin: 'https://skillforgecloud.com',
	// Visit counting: `site-check count` puts GoatCounter's script on every page, the one third-party script.
	goatcounter: 'skillforge',
	scripts: [
		// The Site's one script of its own (static/search.js).
		{ tag: '<script src="/search.js" defer=""></script>', pages: ['skills.html'] }
	],
	// A string allows the address and everything below it; a RegExp must match the whole address.
	urls: [
		'https://console.skillforgecloud.com',
		/https:\/\/mcp\.skillforgecloud\.com\/mcp/,
		// The public registry, and the Site's own repo ("Site source" in the footer) with its skill list.
		'https://github.com/more-than-code/skill-forge',
		/https:\/\/github\.com\/more-than-code\/skill-forge(\.git|-site(\/blob\/main\/skill-forge\.json)?)/,
		// Sources for the home page comparison.
		/https:\/\/code\.claude\.com\/docs\/en\/(discover-plugins|plugins-reference|plugin-evals)/,
		/https:\/\/github\.com\/(vercel-labs\/skills|numman-ali\/openskills)/,
		/https:\/\/skillry\.dev\/(learn\/agents\/claude-code|pricing|creators)/,
		// Sister products in the footer: their home pages only.
		/https:\/\/(defectdrainer\.com|deploybot\.dev)\//,
		// Privacy policies linked from /privacy.
		/https:\/\/www\.(goatcounter\.com\/help\/privacy|cloudflare\.com\/privacypolicy\/)/,
		// A catalog skill's files, in its repository at the catalog's pinned commit (skill-forge #190).
		...skills
			.filter((/** @type {any} */ skill) => skill.source)
			.flatMap((/** @type {any} */ { source }) => ['tree', 'raw'].map((view) => `https://github.com/${source.repo}/${view}/${source.commit}`))
	]
};
