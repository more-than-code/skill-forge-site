// Settings for Product Kit's site-check, which checks the built pages in build/ (`pnpm guard`) and deletes
// the browser code SvelteKit builds (`pnpm build`). What it checks: README.md, "Commands".
import { readFileSync } from 'node:fs';

const readme = readFileSync(new URL('./README.md', import.meta.url), 'utf8');
/** The home page's sections, in order: the ids in README.md's "Home page sections" table. */
const sections = [...readme.split('## Home page sections')[1].split('\n## ')[0].matchAll(/^\| `([a-z-]+)` \|/gm)].map(([, id]) => id);
const consoleLive = process.env.CONSOLE_LIVE === '1';

const { skills } = JSON.parse(readFileSync(new URL('./src/lib/catalog.json', import.meta.url), 'utf8'));

/** @type {import('@more-than-code/product-kit-site-check').Settings} */
export default {
	origin: 'https://skillforgecloud.com',
	// Visit counting: `site-check count` puts GoatCounter's script on every page, the one third-party script.
	goatcounter: 'skillforge',
	scripts: [
		// The skill search (static/search.js).
		{ tag: '<script src="/search.js" defer=""></script>', pages: ['skills.html'] },
		// Marks the section being read in the docs side navigation (Product Kit's docsNavScript).
		{ tag: '<script src="/docs-nav.js" defer=""></script>', pages: ['docs.html'] }
	],
	// The header, footer, way back and video every page takes from Product Kit's `site` package.
	frame: {
		name: 'Skill Forge Cloud',
		links: [
			{ label: 'Skills', href: '/skills' },
			{ label: 'Docs', href: '/docs' }
		],
		github: 'https://github.com/more-than-code/skill-forge',
		signIn: consoleLive ? 'https://console.skillforgecloud.com/' : undefined,
		email: 'support@skillforgecloud.com',
		source: 'https://github.com/more-than-code/skill-forge-site',
		sections
	},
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
