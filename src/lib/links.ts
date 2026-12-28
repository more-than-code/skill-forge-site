// Addresses for the public site, a static site on Cloudflare Pages, separate from the console.
// The site lives at the root domain, skillforgecloud.com (www redirects to it), and the console at
// console.skillforgecloud.com.

/** The site's origin: the root domain. Canonical, og:url, sitemap and robots URLs use it on every host,
 * so www and pages.dev copies never become canonical. */
export const SITE_URL = 'https://skillforgecloud.com';

/** The product's name: the header's brand and og:site_name. */
export const SITE_NAME = 'Skill Forge Cloud';

/** What the link-preview image shows (static/og.png, 1200x630). */
export const OG_IMAGE_ALT = 'Skill Forge Cloud: keep the skills that help your coding agents';

/** The console (a different host); its home page offers Sign in with GitHub. Shown only with CONSOLE_LIVE=1. */
export const SIGN_IN_URL = 'https://console.skillforgecloud.com/';

/** The console's own privacy page and terms, open without signing in. Linked from this site's privacy page. */
export const CONSOLE_PRIVACY_URL = `${SIGN_IN_URL}privacy`;
export const CONSOLE_TERMS_URL = `${SIGN_IN_URL}terms`;

/** The open-source registry and skf CLI: the public catalog's source. */
export const REPO_URL = 'https://github.com/more-than-code/skill-forge';

/** Sister products, linked from every page's footer. Each one links back to the others from its own site. */
export const FAMILY = [
	{ name: 'Defect Drainer', href: 'https://defectdrainer.com/', line: 'Bug fixes from coding agents, proven before you review.' },
	{ name: 'Deploybot', href: 'https://deploybot.dev/', line: 'Let AI agents deploy to your own servers, without the keys.' }
];

/** The home page's film and its cover, the film's own first frame. A changed film gets a new file name: browsers
 * and Cloudflare keep the old one for hours. */
export const VIDEO = {
	film: '/video/pitch-voice-3.mp4',
	cover: '/video/pitch-voice-3.webp',
	title: 'Is this skill worth it? Skill Forge Cloud in one minute'
};

/** A file or folder in the public registry at the snapshot's commit, so links match what the page shows. */
export const sourceUrl = (commit: string, path: string) =>
	`${REPO_URL}/tree/${commit}/${path.split('/').map(encodeURIComponent).join('/')}`;

/** The Site's own repo, linked from the footer as "Site source". */
export const SITE_REPO_URL = 'https://github.com/more-than-code/skill-forge-site';

/** Where people write to us: a mail link in every page's footer. */
export const SUPPORT_EMAIL = 'support@skillforgecloud.com';

/** The privacy policies the privacy page links: the visit counter's and the host's. */
export const GOATCOUNTER_PRIVACY_URL = 'https://www.goatcounter.com/help/privacy';
export const CLOUDFLARE_PRIVACY_URL = 'https://www.cloudflare.com/privacypolicy/';

/** The guide for AI agents, served at /llms.txt. */
export const LLMS_URL = `${SITE_URL}/llms.txt`;

/** The paste-ready prompt on the home page; llms.txt says the same. */
export const AGENT_PROMPT = `Read ${LLMS_URL} and help me set up Skill Forge.`;

/** Installs the skf CLI from the public registry (it is not on npm). */
export const INSTALL_COMMAND = `npm install -g git+${REPO_URL}.git`;

/** A skill's own guide for agents, served at /skills/<name>/llms.txt: how to use it once, or keep it. */
export const skillGuideUrl = (name: string) => `${SITE_URL}/skills/${name}/llms.txt`;

/** The folder a skill installs into: its short name, without the namespace of a full name (<namespace>/<skill>). */
export const skillFolder = (name: string) => name.slice(name.lastIndexOf('/') + 1);

/** "Try it once" on a skill page: the prompt to paste into an agent. Its guide says the same. */
export const tryOncePrompt = (name: string) =>
	`Read ${skillGuideUrl(name)} and use that skill for this task only. Do not add it to my repo.`;

/** "Keep it in your repo" on a skill page: install skf, create skill-forge.json, declare the skill, vendor it.
 * Checked against the skf CLI on skill-forge main; the skill's guide lists the same commands. */
export const keepCommands = (name: string) => [INSTALL_COMMAND, 'skf project init', `skf project add ${name}`, 'skf sync'];

/** A file in the public registry at a commit, as raw text an agent can read. */
export const rawUrl = (commit: string, path: string) =>
	`${REPO_URL}/raw/${commit}/${path.split('/').map(encodeURIComponent).join('/')}`;

/** Skill Forge Cloud's MCP server (Streamable HTTP, OAuth sign-in through the console). Shown only with
 * CONSOLE_LIVE=1, like the console. The guard checks the docs page and llms.txt both carry this URL. */
export const MCP_URL = 'https://mcp.skillforgecloud.com/mcp';

/** Where a visitor asks to be let in: a mail to the support address, as on the console's sign-in page. New accounts are
 * by invitation for now. Remove it, and the lines that say so, once sign-up is open. */
export const ACCESS_URL = `mailto:${SUPPORT_EMAIL}?subject=Invitation%20to%20Skill%20Forge%20Cloud`;
