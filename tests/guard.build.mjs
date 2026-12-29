// Checks what is particular to this Site in build/ (run `pnpm build` first). Every rule is about what visitors get.
// Scripts, addresses, links, link previews and crawler files are checked by Product Kit's site-check
// (site-check.config.mjs), which `pnpm guard` runs first.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const build = fileURLToPath(new URL('../build/', import.meta.url));
const snapshot = JSON.parse(readFileSync(new URL('../src/lib/catalog.json', import.meta.url), 'utf8'));

/** @param {string} dir @returns {string[]} */
const walk = (dir) =>
	readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));

assert.ok(existsSync(build), 'build/ is missing: run pnpm build first');
const files = walk(build).map((f) => relative(build, f));
const text = files.filter((f) => /\.(html|css|txt|xml|svg|js|json)$/.test(f) || f === '_headers');
// Every page of the Site: all but the film's own page, which only the home page's frame shows.
const PLAYER = 'video/player.html';
const pages = files.filter((f) => f.endsWith('.html') && f !== PLAYER);
const read = (f) => readFileSync(join(build, f), 'utf8');

// The shared constants in src/lib/links.ts, read as text so the guard checks the built output against them.
const links = readFileSync(new URL('../src/lib/links.ts', import.meta.url), 'utf8');
const MCP_URL = links.match(/export const MCP_URL = '([^']+)'/)?.[1];
const SITE_URL = links.match(/export const SITE_URL = '([^']+)'/)?.[1];

test('search.js has its elements and builds no markup, and the CSP allows only GoatCounter beyond the Site', () => {
	// search.js does nothing unless the page has all four of its elements.
	for (const id of ['search-form', 'search-q', 'search-status', 'search-results']) assert.match(read('skills.html'), new RegExp(`id="${id}"`), id);
	assert.doesNotMatch(read('search.js'), /innerHTML|outerHTML|insertAdjacentHTML|eval\(|new Function|document\.write/, 'search.js builds results with textContent only');
	// Beyond the Site itself, the CSP allows only GoatCounter: its script host and its count endpoint.
	assert.match(read('_headers'), /img-src 'self' https:\/\/skillforge\.goatcounter\.com; style-src 'self'; script-src 'self' https:\/\/gc\.zgo\.at; connect-src 'self' https:\/\/skillforge\.goatcounter\.com;/);
	assert.doesNotMatch(read('_headers'), /unsafe-/);
});

test('the home page marks Evaluate as Coming, or shows it with a next step and the video once the console is live', () => {
	const home = read('index.html');
	const live = process.env.CONSOLE_LIVE === '1';
	const evaluate = home.match(/<li class="panel[^"]*">(?:(?!<\/li>)[\s\S])*<h3[^>]*>Evaluate<\/h3>[\s\S]*?<\/li>/)?.[0] ?? '';
	assert.ok(evaluate, 'the Evaluate step');
	assert.equal(/>Coming<\/span>/.test(evaluate), !live, 'Coming label only while the console is off');
	assert.equal(evaluate.includes('href="/docs#test-a-skill"'), live, 'the next step');
	assert.equal(read('docs.html').includes('id="test-a-skill"'), live, 'and its part of the docs');
	assert.equal(home.split('data-site-video').length - 1, live ? 1 : 0, 'one film');
	if (!live) return;
	const hero = home.match(/<section class="hero[^"]*">[\s\S]*?<\/section>/)?.[0] ?? '';
	assert.match(hero, /data-site-video/, 'in the hero');
	assert.match(read('_headers'), /; media-src 'self';/);
	// What a visitor sees before pressing play: a scene from the film itself, so nothing jumps when it starts.
	const cover = hero.match(/<img src="\/video\/([^"]+)\.webp"/)?.[1];
	assert.ok(cover, 'the cover');
	assert.match(hero, /Watch the video<\/span>\s*<span class="length[^"]*">1:00</, 'what the button does, and the length');
	assert.ok(read(PLAYER).includes(`src="/video/${cover}.mp4"`), 'the cover is from the film it covers');
});

test('the search index lists every skill', () => {
	const index = JSON.parse(read('search-index.json'));
	for (const s of snapshot.skills) assert.ok(index.some((e) => e.kind === 'Skill' && e.url === `/skills/${s.name}`), s.name);
	// Same-origin paths only: no //host, no /\host, nothing a browser could read as another origin.
	for (const e of index) {
		assert.match(e.url, /^\/(?![/\\])[A-Za-z0-9\-._~/#]*$/, `relative URL: ${e.url}`);
		assert.equal(new URL(e.url, 'https://site.test').origin, 'https://site.test', e.url);
	}
});

test('no inline styles, so the CSP in _headers (style-src self) holds', () => {
	for (const f of pages) assert.doesNotMatch(read(f), /<style|\sstyle=/i, f);
	assert.match(read('_headers'), /Content-Security-Policy: default-src 'none'/);
});

test('the site is in English: no CJK characters in any built page or text file', () => {
	const cjk = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Bopomofo}\u3000-\u303F\uFF00-\uFFEF]/u;
	for (const f of text) assert.doesNotMatch(read(f), cjk, f);
});

test('every skill and tag has a page, and llms.txt lists every skill', () => {
	const tags = new Set(snapshot.skills.flatMap((s) => s.tags));
	for (const s of snapshot.skills) assert.ok(files.includes(`skills/${s.name}.html`), s.name);
	for (const t of tags) assert.ok(files.includes(`tags/${t}.html`), t);
	const llms = read('llms.txt');
	for (const s of snapshot.skills) assert.ok(llms.includes(`[${s.name}](`), `llms.txt: ${s.name}`);
});

test('every skill page offers Try it once and Keep it in your repo, and its llms.txt says the same', () => {
	const repo = links.match(/export const REPO_URL = '([^']+)'/)?.[1];
	for (const s of snapshot.skills) {
		const page = read(`skills/${s.name}.html`);
		const prompt = `Read ${SITE_URL}/skills/${s.name}/llms.txt and use that skill for this task only. Do not add it to my repo.`;
		const commands = [`npm install -g git+${repo}.git`, 'skf project init', `skf project add ${s.name}`, 'skf sync'].join('\n');
		const use = page.match(/<section class="use[^"]*" aria-labelledby="use-title">([\s\S]*?)<\/section>/)?.[1] ?? '';
		assert.ok(use, `${s.name}: Use it box`);
		assert.ok(page.indexOf('class="summary"') < page.indexOf('id="use-title"'), `${s.name}: Use it under the summary`);
		assert.match(use, />Try it once<\/h3>[\s\S]*>Keep it in your repo<\/h3>/, `${s.name}: both ways, in order`);
		assert.ok(use.includes(`>${prompt}</p>`), `${s.name}: prompt`);
		assert.ok(use.includes(`<code>${commands}</code>`), `${s.name}: commands`);
		assert.ok(use.includes(`href="/skills/${s.name}/llms.txt"`), `${s.name}: guide link`);
		const guide = read(`skills/${s.name}/llms.txt`);
		assert.ok(guide.startsWith(`# ${s.name} ${s.version} (Skill Forge)\n`), `${s.name}: guide title`);
		assert.ok(guide.includes(prompt), `${s.name}: guide names the prompt`);
		assert.ok(guide.includes(commands), `${s.name}: guide lists the commands`);
		// Skills install into a folder of their short name, whatever the namespace.
		assert.ok(guide.includes(`into ~/.claude/skills/${s.name.split('/').at(-1)}/ so`), `${s.name}: guide names the folder`);
		// A catalog skill is read from its repository at the catalog's pinned commit.
		const raw = s.source ? `https://github.com/${s.source.repo}/raw/${s.source.commit}` : `${repo}/raw/${snapshot.source.commit}`;
		for (const file of s.files) {
			assert.ok(guide.includes(`- ${file}: ${raw}/${s.path}/${file}\n`), `${s.name}: ${file} at its commit`);
		}
		if (!s.origin.official && s.source) assert.ok(guide.includes(`By ${s.origin.author}, licence ${s.origin.license}`), `${s.name}: guide names its author and licence`);
		// What a skill needs is shown in full on its page and in its guide, however long.
		if (s.requires) {
			assert.ok(page.includes(s.requires.replaceAll('&', '&amp;')), `${s.name}: page shows its requires`);
			assert.ok(guide.includes(`- Requires: ${s.requires} (`), `${s.name}: guide names its requires`);
		}
	}
	assert.ok(read('llms.txt').includes(`${SITE_URL}/skills/security-baseline/llms.txt`), 'main llms.txt points at a skill guide');
	// A skill declared by its full name (<namespace>/<skill>) has its guide one folder deeper.
	for (const path of ['/skills/:name/llms.txt', '/skills/:namespace/:name/llms.txt']) {
		assert.ok(read('_headers').includes(`\n${path}\n  Content-Type: text/plain; charset=utf-8\n`), path);
	}
});

test('a skill with a showcase shows each section it has, and shows every image it names', () => {
	for (const s of snapshot.skills.filter((s) => s.showcase)) {
		const page = read(`skills/${s.name}.html`);
		const c = s.showcase;
		const sections = { 'value-title': true, 'how-title': true, 'workflow-title': !c.operation, 'model-title': !!c.model, 'fit-title': !!c.fit, 'uses-title': !!c.useCases, 'action-title': c.inAction.length > 0 };
		for (const [id, shown] of Object.entries(sections)) assert.equal(page.includes(`id="${id}"`), shown, `${s.name}: ${id}`);
		assert.equal(page.includes('class="highlights'), !!c.highlights, `${s.name}: highlights`);
		// Reading layers: how to use it comes right under the summary, before the value and the diagrams, and the
		// full description is folded away.
		assert.ok(page.indexOf('id="use-title"') < page.indexOf('id="value-title"'), `${s.name}: Use it before value`);
		assert.match(page, /<details class="full[^"]*"><summary[^>]*><h2[^>]*>Full description<\/h2>/, `${s.name}: description folded`);
		for (const item of s.showcase.inAction.filter((i) => i.kind === 'image')) {
			assert.ok(page.includes(`src="/showcase/${s.name}/${item.file}"`), `${s.name}: img ${item.file}`);
		}
	}
	for (const s of snapshot.skills.filter((s) => !s.showcase)) {
		assert.ok(!read(`skills/${s.name}.html`).includes('id="value-title"'), `${s.name} has no showcase`);
	}
});

test('Pages files: headers, the two redirects and the name in llms.txt', () => {
	// The old search and harness pages. Pages keeps the query string, so /search?q=x opens the same search on /skills.
	assert.equal(read('_redirects'), '/search /skills 301\n/harness /docs#cloud-sessions 301\n');
	for (const f of ['search.html', 'harness.html']) assert.ok(!files.includes(f), f);
	assert.match(read('_headers'), /X-Content-Type-Options: nosniff/);
	assert.match(read('_headers'), /^  Strict-Transport-Security: max-age=31536000$/m); // HTTPS only (DD vcbw)
	assert.match(read('llms.txt'), /^# Skill Forge Cloud\n/);
});

test('no page has a robots meta (noindex comes from _headers on preview hosts only)', () => {
	for (const f of pages) assert.doesNotMatch(read(f), /name="robots"/, f);
});

test('Sign in appears only when the console is live', () => {
	const home = read('index.html');
	if (process.env.CONSOLE_LIVE === '1') {
		const signIn = [...home.matchAll(/href="https:\/\/console\.skillforgecloud\.com\/"/g)];
		assert.equal(signIn.length, 1, 'one Sign in, in the header');
		assert.equal(home.split('https://console.skillforgecloud.com/?request=invitation').length - 1, 1, 'one way to ask for an invitation');
		// Only invited GitHub accounts can sign in for now, so every page that offers it says so and how to ask.
		for (const f of ['index.html', 'docs.html', 'llms.txt']) {
			const page = read(f).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ');
			assert.match(page, /by invitation (only )?for now/, f);
			assert.match(page, /request an invitation/i, f);
			assert.ok(read(f).includes('https://console.skillforgecloud.com/?request=invitation'), f);
			assert.doesNotMatch(read(f), /title=Access/, f);
		}
		assert.match(read('skills.html'), /href="https:\/\/console\.skillforgecloud\.com\/"/, 'header on other pages');
	} else {
		for (const f of text) assert.doesNotMatch(read(f), /console\.skillforgecloud\.com/, f);
	}
});

test('the hero has one primary action, Browse skills, and a secondary button to the agent guide', () => {
	const hero = read('index.html').match(/<section class="hero[^"]*">([\s\S]*?)<\/section>/)?.[1] ?? '';
	assert.deepEqual([...hero.matchAll(/<a class="button primary[^"]*" href="([^"]+)"/g)].map((m) => m[1]), ['/skills']);
	assert.deepEqual([...hero.matchAll(/<a class="button(?! primary)[^"]*" href="([^"]+)"/g)].map((m) => m[1]), ['/docs#agents']);
	assert.match(read('docs.html'), /id="agents"/);
});

test('the agent guide: the prompt on the page names llms.txt, and the MCP URL matches llms.txt', () => {
	assert.ok(MCP_URL && SITE_URL, 'links.ts exports MCP_URL and SITE_URL');
	const docs = read('docs.html');
	const llms = read('llms.txt');
	const prompt = `Read ${SITE_URL}/llms.txt and help me set up Skill Forge.`;
	assert.ok(docs.includes(prompt), 'prompt on the docs page');
	assert.ok(llms.includes(prompt), 'prompt in llms.txt');
	assert.match(docs, /href="\/llms\.txt"/);
	if (process.env.CONSOLE_LIVE === '1') {
		assert.ok(docs.includes(`>${MCP_URL}<`), 'MCP URL on the docs page');
		assert.ok(llms.includes(`Server URL: ${MCP_URL}\n`), 'MCP URL in llms.txt');
	} else {
		for (const f of text) assert.doesNotMatch(read(f), /mcp\.skillforgecloud\.com|Connect over MCP/, f);
	}
});

test('the docs page holds what /harness explained, usage only once the console is live', () => {
	const docs = read('docs.html');
	assert.match(docs, /id="cloud-sessions"/, 'the section /harness redirects to');
	assert.ok(read('llms.txt').includes(`${SITE_URL}/docs#cloud-sessions`), 'llms.txt');
	assert.equal(/Record use, if you switch it on/.test(docs), process.env.CONSOLE_LIVE === '1');
	for (const f of text.filter((f) => f.endsWith('.html'))) assert.doesNotMatch(read(f), /href="\/(harness|search)[?#"]/, `${f}: links to a page that is gone`);
});

test('the privacy page says how visits are counted', () => {
	const page = read('privacy.html').replace(/\s+/g, ' ');
	assert.match(page, /GoatCounter keeps your IP address and browser details for a short time, less than a day/);
	assert.equal(/<h2[^>]*>The console<\/h2>/.test(page), process.env.CONSOLE_LIVE === '1');
	for (const own of ['privacy', 'terms']) assert.equal(page.includes(`href="https://console.skillforgecloud.com/${own}"`), process.env.CONSOLE_LIVE === '1', own);
});

test('every page has the shared header and footer, the 404 page too (site-check compares what they hold)', () => {
	assert.ok(pages.includes('404.html'));
	for (const f of pages) for (const part of ['data-site-header', 'data-site-footer']) assert.equal(read(f).split(`${part}=`).length - 1, 1, `${f}: ${part}`);
});

test('the docs side navigation lists every section of the page, in order', () => {
	const docs = read('docs.html').split('</main>')[0];
	const side = docs.match(/<div class="side[^"]*">[\s\S]*?<\/nav>/)?.[0] ?? '';
	const listed = [...side.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
	assert.deepEqual(listed, [...docs.matchAll(/<h2 id="([^"]+)"/g)].map((m) => m[1]));
	assert.ok(listed.length > 0 && listed.length === docs.split('<h2').length - 1, 'every section has an id');
});
