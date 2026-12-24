import assert from 'node:assert/strict';
import { test } from 'node:test';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
	PATTERNS,
	SHOWCASE_LIMITS,
	SHOWCASE_PATTERNS,
	buildCatalog,
	checkFits,
	checkImage,
	checkShowcase,
	cloudSkills,
	englishOnly,
	repoLicense,
	frontmatterDescription,
	inPublicCopy,
	skillDates,
	trackedBlob
} from '../scripts/catalog-lib.mjs';

test('frontmatterDescription reads plain, quoted and block descriptions', () => {
	assert.equal(frontmatterDescription('---\nname: a\ndescription: Plain text.\n---\nbody'), 'Plain text.');
	assert.equal(frontmatterDescription('---\ndescription: "Quoted: yes"\n---\n'), 'Quoted: yes');
	assert.equal(
		frontmatterDescription('---\nname: a\ndescription: >\n  Folded over\n  two lines.\nother: x\n---\n'),
		'Folded over two lines.'
	);
	assert.equal(frontmatterDescription('---\ndescription: |\n  Literal\n  block\n---\n'), 'Literal block');
	assert.equal(frontmatterDescription('---\r\ndescription: CRLF works\r\n---\r\n'), 'CRLF works');
	assert.equal(frontmatterDescription('\uFEFF---\ndescription: BOM\n---\n'), 'BOM');
	assert.equal(frontmatterDescription("---\ndescription: 'It''s'\n---\n"), "It's");
	assert.equal(frontmatterDescription('---\ndescription: Plain that\n  continues.\nname: a\n---\n'), 'Plain that continues.');
	assert.equal(frontmatterDescription('---\ndescription: x\n---extra\n'), '', 'closing fence must be a whole line');
	assert.throws(() => frontmatterDescription('---\ndescription: "unclosed\n  more"\n---\n'), /unclosed/);
	assert.throws(() => frontmatterDescription('---\ndescription: "a \\" b"\n---\n'), /escapes/);
	assert.equal(frontmatterDescription('no frontmatter'), '');
	assert.equal(frontmatterDescription('---\nname: a\n---\n'), '');
});

const DATES = { added: '2026-06-11T19:36:07+12:00', updated: '2026-09-02T19:55:50+12:00' };
const LIC = 'Apache-2.0';
const read = () => ({ description: 'd', files: ['SKILL.md'], ...DATES });
const registry = (skills) => ({ version: '1.0.0', skills, managedSubagents: [{}], managedHooks: [], instructionVariants: [{}, {}] });
const skill = (over = {}) => ({ type: 'skill', name: 'b-skill', version: '0.1.0', path: 'inventory/skills/b', tags: ['x'], ...over });

test('buildCatalog keeps installable, unretired skills, sorted, with counts', () => {
	const catalog = buildCatalog(
		registry([
			skill(),
			skill({ name: 'a-skill' }),
			skill({ name: 'hidden', installable: false }),
			skill({ name: 'old', tags: ['x', 'retired'] }),
			{ type: 'hooks', name: 'h' }
		]),
		read,
		LIC
	);
	assert.deepEqual(catalog.skills.map((s) => s.name), ['a-skill', 'b-skill']);
	assert.deepEqual(catalog.counts, { skills: 2, subagentSets: 1, hookSets: 0, instructionVariants: 2 });
});

test('buildCatalog refuses names, versions and tags it cannot show safely', () => {
	assert.throws(() => buildCatalog(registry([skill({ name: '<b>' })]), read, LIC), /bad skill name/);
	assert.throws(() => buildCatalog(registry([skill({ version: '1.0' })]), read, LIC), /bad version/);
	assert.throws(() => buildCatalog(registry([skill({ tags: ['../x'] })]), read, LIC), /bad tag/);
	assert.throws(() => buildCatalog(registry([skill({ path: 'inventory/skills/../../etc' })]), read, LIC), /bad path/);
	assert.throws(() => buildCatalog(registry([skill({ path: '/etc' })]), read, LIC), /bad path/);
	assert.throws(() => buildCatalog(registry([skill()]), () => ({ description: '', files: ['SKILL.md'], ...DATES }), LIC), /no description/);
	for (const file of ['../x', 'a/../b', 'a#b', 'a?b', 'a%2e', '.']) {
		assert.throws(() => buildCatalog(registry([skill()]), () => ({ description: 'd', files: [file], ...DATES }), LIC), /bad file/, file);
	}
	for (const dates of [{}, { added: 'yesterday', updated: DATES.updated }, { added: DATES.updated, updated: DATES.added }]) {
		assert.throws(() => buildCatalog(registry([skill()]), () => ({ description: 'd', files: ['SKILL.md'], ...dates }), LIC), /bad added\/updated/);
	}
});

test('buildCatalog labels own skills official under the registry licence and upstream ones by author', () => {
	const gh = { source: 'github:anthropics/knowledge-work-plugins', path: 'marketing/skills/brand-review', commit: 'a'.repeat(40), license: 'Apache-2.0', modified: true };
	const plugin = { source: 'plugin:marketing-psychology@0.1.0 (installed copy, 2026-11-30)', license: 'MIT', copyright: 'Copyright (c) 2025 Jane Doe' };
	const other = { source: 'github:someone/skills', license: 'MIT', commit: 'b'.repeat(40) };
	const catalog = buildCatalog(
		registry([skill(), skill({ name: 'gh', upstream: gh }), skill({ name: 'plug', upstream: plugin }), skill({ name: 'other', upstream: other })]),
		read,
		'MIT'
	);
	assert.deepEqual(
		Object.fromEntries(catalog.skills.map((s) => [s.name, s.origin])),
		{
			'b-skill': { official: true, author: 'Skill Forge', license: 'MIT' },
			gh: { official: false, author: 'Anthropic', license: 'Apache-2.0' },
			other: { official: false, author: 'someone', license: 'MIT' },
			plug: { official: false, author: 'Jane Doe', license: 'MIT' }
		}
	);
	const bad = (upstream) => () => buildCatalog(registry([skill({ upstream })]), read, LIC);
	assert.throws(bad({ ...gh, license: undefined }), /bad upstream licence/);
	assert.throws(bad({ ...gh, license: '<b>' }), /bad upstream licence/);
	assert.throws(bad({ ...gh, source: 'https://example.com/x' }), /unknown upstream source/);
	assert.throws(bad({ ...plugin, copyright: undefined }), /no author/);
	assert.throws(bad({ ...plugin, copyright: 'Copyright (c) 2025 <script>' }), /no author/);
	assert.throws(bad(null), /bad upstream/);
	assert.throws(() => buildCatalog(registry([skill()]), read, undefined), /bad registry licence/);
});

test('buildCatalog carries a skill\'s requires as plain text, null when it has none', () => {
	const catalog = buildCatalog(registry([skill(), skill({ name: 'notes', requires: 'Briefed connector' })]), read, LIC);
	assert.deepEqual(
		Object.fromEntries(catalog.skills.map((s) => [s.name, s.requires])),
		{ 'b-skill': null, notes: 'Briefed connector' }
	);
	for (const requires of ['', ' Briefed', 'Briefed ', '<b>Briefed</b>', 'a\nb', 'x'.repeat(61), 42, null]) {
		assert.throws(() => buildCatalog(registry([skill({ requires })]), read, LIC), /bad requires/, JSON.stringify(requires));
	}
	assert.doesNotThrow(() => buildCatalog(registry([skill({ requires: 'x'.repeat(60) })]), read, LIC));
});

test('repoLicense reads Apache 2.0 and MIT LICENSE files', () => {
	assert.equal(repoLicense('                                 Apache License\n                           Version 2.0, January 2004\n'), 'Apache-2.0');
	assert.equal(repoLicense('MIT License\n\nCopyright (c) 2026 x\n\nPermission is hereby granted, free of charge'), 'MIT');
	assert.throws(() => repoLicense('All rights reserved.'), /neither/);
});

test('the committed snapshot is well formed', () => {
	const snapshot = JSON.parse(readFileSync(new URL('../src/lib/catalog.json', import.meta.url), 'utf8'));
	assert.equal(snapshot.source.repo, 'more-than-code/skill-forge');
	assert.match(snapshot.source.commit, /^[0-9a-f]{40}$/);
	assert.ok(!Number.isNaN(Date.parse(snapshot.source.committedAt)));
	if (snapshot.cloud?.readAt !== undefined) assert.match(snapshot.cloud.readAt, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);
	assert.equal(snapshot.counts.skills, snapshot.skills.length);
	assert.ok(snapshot.skills.length > 0);
	for (const s of snapshot.skills) {
		assert.ok(s.description, `${s.name} has a description`);
		assert.ok(s.files.includes('SKILL.md'), `${s.name} lists SKILL.md`);
		// A hand-edited snapshot gets the same checks as a generated one: these values reach
		// sitemap.xml, llms.txt and URLs unescaped.
		assert.match(s.name, s.source ? PATTERNS.SKILL_NAME : PATTERNS.NAME);
		assert.match(s.version, PATTERNS.VERSION);
		// A catalog skill's path is in its own repository, at its pinned commit.
		if (s.source) {
			assert.match(s.source.repo, /^[A-Za-z0-9-]+\/[A-Za-z0-9._-]+$/, `${s.name}: source repo`);
			assert.match(s.source.commit, /^[0-9a-f]{40}$/, `${s.name}: source commit`);
			assert.match(s.path, PATTERNS.FILE_PATH);
			assert.equal(s.origin.official, ['more-than-code/skill-forge', 'more-than-code/skill-forge-skills'].includes(s.source.repo), `${s.name}: official only from Skill Forge`);
		} else assert.match(s.path, PATTERNS.SKILL_PATH);
		for (const tag of s.tags) assert.match(tag, PATTERNS.NAME);
		for (const file of s.files) assert.match(file, PATTERNS.FILE_PATH);
		assert.match(s.added, PATTERNS.DATE, `${s.name} added`);
		assert.match(s.updated, PATTERNS.DATE, `${s.name} updated`);
		assert.ok(Date.parse(s.added) <= Date.parse(s.updated), `${s.name}: added before updated`);
		assert.equal(typeof s.origin?.official, 'boolean', `${s.name}: origin`);
		assert.ok(s.origin.author && s.origin.license, `${s.name}: author and licence`);
		if (s.requires !== null && s.requires !== undefined) {
			assert.match(s.requires, s.source ? PATTERNS.REQUIRES_NOTE : PATTERNS.REQUIRES, `${s.name}: requires`);
		}
		for (const item of s.showcase?.inAction ?? []) {
			assert.ok(['image', 'excerpt', 'swatches'].includes(item.kind), `${s.name}: item kind`);
			if (item.kind === 'image') assert.match(item.file, SHOWCASE_PATTERNS.IMAGE_FILE);
			for (const swatch of item.swatches ?? []) assert.match(swatch.hex, SHOWCASE_PATTERNS.HEX);
		}
	}
});

const showcase = () => ({
	value: 'Saves time.',
	howItWorks: { title: 'Two parts', stages: [{ name: 'In', lines: ['a'] }, { name: 'Out', lines: ['b'], accent: true }] },
	workflow: ['One', 'Two'],
	inAction: [
		{ caption: 'c', source: 's', image: { file: 'shot.png', alt: 'a' } },
		{ caption: 'c', source: 's', excerpt: 'x\ny' },
		{ caption: 'c', source: 's', swatches: [{ name: 'brand', hex: '#E96800' }] }
	],
	extra: 'dropped'
});

test('checkShowcase keeps only the shown fields and tags each item with its kind', () => {
	const out = checkShowcase(showcase(), 'x');
	assert.equal('extra' in out, false);
	assert.deepEqual(out.inAction.map((i) => i.kind), ['image', 'excerpt', 'swatches']);
	assert.equal(out.howItWorks.stages[0].accent, false);
	assert.equal(out.inAction[0].file, 'shot.png');
});

test('checkShowcase refuses what the page could not show safely', () => {
	const bad = (edit) => {
		const data = showcase();
		edit(data);
		return () => checkShowcase(data, 'x');
	};
	assert.throws(bad((d) => (d.inAction[0].image.file = '../x.png')), /plain image name/);
	assert.throws(bad((d) => (d.inAction[0].image.file = 'x.svg')), /plain image name/);
	assert.throws(bad((d) => (d.inAction[2].swatches[0].hex = 'red;}')), /#RRGGBB/);
	assert.throws(bad((d) => (d.value = 'a\u0007b')), /printable/);
	assert.throws(bad((d) => (d.inAction[1].image = { file: 'a.png', alt: 'a' })), /exactly one/);
	assert.throws(bad((d) => (d.workflow = ['only one'])), /2 to 6/);
	assert.throws(bad((d) => (d.howItWorks.stages[0].lines = [])), /1 to 4/);
});

test('showcase images in static/ are exactly the ones the snapshot names', () => {
	const snapshot = JSON.parse(readFileSync(new URL('../src/lib/catalog.json', import.meta.url), 'utf8'));
	const named = new Set(
		snapshot.skills.flatMap((s) => (s.showcase?.inAction ?? []).filter((i) => i.kind === 'image').map((i) => `${s.name}/${i.file}`))
	);
	const dir = fileURLToPath(new URL('../static/showcase/', import.meta.url));
	let present = [];
	try {
		present = readdirSync(dir, { recursive: true, withFileTypes: true })
			.filter((e) => e.isFile())
			.map((e) => relative(dir, join(e.parentPath ?? e.path, e.name)));
	} catch (error) {
		if (error.code !== 'ENOENT') throw error;
	}
	assert.deepEqual(present.sort(), [...named].sort());
});

test('checkShowcase enforces the layout limits, one accent and object items', () => {
	const bad = (edit) => {
		const data = showcase();
		edit(data);
		return () => checkShowcase(data, 'x');
	};
	assert.throws(bad((d) => (d.howItWorks.stages[0].name = 'n'.repeat(SHOWCASE_LIMITS.stageName + 1))), /printable/);
	assert.throws(bad((d) => (d.howItWorks.stages[0].lines = ['l'.repeat(SHOWCASE_LIMITS.stageLine + 1)])), /printable/);
	assert.throws(bad((d) => (d.inAction[2].swatches[0].name = 's'.repeat(SHOWCASE_LIMITS.swatchName + 1))), /printable/);
	assert.throws(bad((d) => (d.howItWorks.stages = Array.from({ length: 5 }, () => ({ name: 'a', lines: ['b'] })))), /2 to 4/);
	assert.throws(bad((d) => d.howItWorks.stages.forEach((st) => (st.accent = true))), /more than one accent/);
	assert.throws(bad((d) => (d.inAction[0] = null)), /not an object/);
	assert.throws(bad((d) => (d.inAction[0].caption = 'flip \u202E')), /printable/);
	assert.throws(bad((d) => delete d.howItWorks), /needs howItWorks or operation/);
});

test('checkImage accepts real PNG bytes only, under the size cap', () => {
	const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(8)]);
	checkImage(png, 'a/b.png');
	assert.throws(() => checkImage(Buffer.from('<svg/>'), 'a/b.png'), /not a png/);
	assert.throws(() => checkImage(png, 'a/b.jpg'), /not a jpg/);
	assert.throws(() => checkImage(Buffer.concat([png, Buffer.alloc(SHOWCASE_LIMITS.imageBytes)]), 'a/b.png'), /larger than/);
});

test('trackedBlob reads committed regular files only, never through a link', (t) => {
	const repo = mkdtempSync(join(tmpdir(), 'site-blob-'));
	t.after(() => rmSync(repo, { recursive: true, force: true }));
	const git = (...args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8' });
	git('init', '-q');
	mkdirSync(join(repo, 'showcase', 'x'), { recursive: true });
	writeFileSync(join(repo, 'showcase', 'x', 'real.png'), 'committed');
	writeFileSync(join(repo, 'secret.txt'), 'do not publish');
	symlinkSync('../../secret.txt', join(repo, 'showcase', 'x', 'link.png'));
	git('add', '-A');
	git('-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'commit', '-q', '-m', 'x');
	writeFileSync(join(repo, 'showcase', 'x', 'untracked.png'), 'not committed');
	assert.equal(trackedBlob(repo, 'showcase/x/real.png')?.toString(), 'committed');
	assert.equal(trackedBlob(repo, 'showcase/x/link.png'), null);
	assert.equal(trackedBlob(repo, 'showcase/x/untracked.png'), null);
	assert.equal(trackedBlob(repo, 'showcase/x/missing.png'), null);
});

test('englishOnly drops inline CJK terms from descriptions and refuses any left over', () => {
	assert.equal(englishOnly('colours (主色 primary, 辅色 secondary) plus', 'a'), 'colours (primary, secondary) plus');
	assert.equal(englishOnly('interface ("quiet UI", 安静的页面: greyscale first)', 'b'), 'interface ("quiet UI": greyscale first)');
	assert.equal(englishOnly('Plain English only.', 'c'), 'Plain English only.');
	assert.throws(() => englishOnly('ends in 中文', 'd'), /still has CJK/);
	assert.throws(() => checkShowcase({ ...showcase(), value: '价值 first' }, 'x'), /in English/);
});

// ---- Skill dates from git history (skillDates) and how the Site shows them ----

test('skillDates: renames are not updates, unrelated commits change nothing, dates are min and max', () => {
	const repo = mkdtempSync(join(tmpdir(), 'dates-'));
	try {
		const run = (date, ...args) =>
			execFileSync('git', ['-C', repo, ...args], {
				encoding: 'utf8',
				env: { ...process.env, GIT_COMMITTER_DATE: date, GIT_AUTHOR_DATE: date, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null' }
			});
		const commit = (date, message) => run(date, '-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'commit', '-q', '-m', message);
		run('2026-01-01T00:00:00Z', 'init', '-q');
		mkdirSync(join(repo, 'old', 'x'), { recursive: true });
		writeFileSync(join(repo, 'old', 'x', 'SKILL.md'), 'one\n'.repeat(20));
		run('2026-01-01T00:00:00Z', 'add', '.');
		commit('2026-01-01T00:00:00Z', 'add x');
		writeFileSync(join(repo, 'old', 'x', 'SKILL.md'), 'one\n'.repeat(20) + 'two\n');
		run('2026-03-01T00:00:00Z', 'add', '.');
		commit('2026-03-01T00:00:00Z', 'edit x');
		mkdirSync(join(repo, 'inventory', 'skills'), { recursive: true });
		run('2026-05-01T00:00:00Z', 'mv', 'old/x', 'inventory/skills/x');
		commit('2026-05-01T00:00:00Z', 'move x (pure rename)');
		writeFileSync(join(repo, 'unrelated.txt'), 'u\n');
		run('2026-06-01T00:00:00Z', 'add', '.');
		commit('2026-06-01T00:00:00Z', 'unrelated');
		// Git prints a UTC committer date as +00:00 or Z depending on its version: compare instants.
		const at = (/** @type {{ added: string, updated: string }} */ d) => ({ added: Date.parse(d.added), updated: Date.parse(d.updated) });
		assert.deepEqual(at(skillDates(repo, 'inventory/skills/x', ['SKILL.md'])), {
			added: Date.parse('2026-01-01T00:00:00Z'),
			updated: Date.parse('2026-03-01T00:00:00Z')
		});

		// A later commit whose committer date is older than the edit (as after a rebase): max still wins.
		writeFileSync(join(repo, 'inventory', 'skills', 'x', 'SKILL.md'), 'one\n'.repeat(20) + 'three\n');
		run('2026-02-01T00:00:00Z', 'add', '.');
		commit('2026-02-01T00:00:00Z', 'back-dated edit');
		assert.equal(Date.parse(skillDates(repo, 'inventory/skills/x', ['SKILL.md']).updated), Date.parse('2026-03-01T00:00:00Z'));

		// A skill only ever moved, never changed: updated equals added.
		mkdirSync(join(repo, 'old', 'y'), { recursive: true });
		writeFileSync(join(repo, 'old', 'y', 'SKILL.md'), 'why\n'.repeat(20));
		run('2026-07-01T00:00:00Z', 'add', '.');
		commit('2026-07-01T00:00:00Z', 'add y');
		run('2026-08-01T00:00:00Z', 'mv', 'old/y', 'inventory/skills/y');
		commit('2026-08-01T00:00:00Z', 'move y');
		const y = skillDates(repo, 'inventory/skills/y', ['SKILL.md']);
		assert.equal(Date.parse(y.added), Date.parse('2026-07-01T00:00:00Z'));
		assert.equal(y.updated, y.added);

		assert.throws(() => skillDates(repo, 'inventory/skills/x', ['missing.md']), /no commit adds inventory\/skills\/x\/SKILL.md/);
	} finally {
		rmSync(repo, { recursive: true, force: true });
	}
});

test('recentSkills orders by updated, newest first, then by name; changeLabel compares UTC days', async () => {
	const { recentSkills, changeLabel, formatDate } = await import('../src/lib/dates.js');
	const skills = [
		{ name: 'b', added: '2026-01-01T00:00:00Z', updated: '2026-05-01T00:00:00Z' },
		{ name: 'a', added: '2026-01-01T00:00:00Z', updated: '2026-05-01T00:00:00Z' },
		{ name: 'c', added: '2026-06-01T00:00:00Z', updated: '2026-06-01T00:00:00Z' },
		{ name: 'd', added: '2026-01-01T00:00:00Z', updated: '2026-02-01T00:00:00Z' }
	];
	assert.deepEqual(recentSkills(skills, 3).map((s) => s.name), ['c', 'a', 'b']);
	assert.equal(changeLabel(skills[2]), 'Added');
	assert.equal(changeLabel(skills[0]), 'Updated');
	// Same UTC day, different local days in +13:00: still "Added".
	assert.equal(changeLabel({ added: '2026-11-28T20:19:26+13:00', updated: '2026-11-28T21:37:55+13:00' }), 'Added');
	assert.equal(formatDate('2026-11-28T23:39:59+13:00'), '28 November 2026');
});

const explainer = () => ({
	value: 'v',
	model: { title: 't', layers: [{ name: 'a', holds: 'h', owner: 'o' }, { name: 'b', holds: 'h', owner: 'o', ownerNote: 'n', accent: true }] },
	operation: { title: 't', reads: [{ name: 'r', lines: ['l'] }], steps: [{ name: 's' }, { name: 's2', lines: ['l'] }], outputs: [{ name: 'o', lines: ['l'] }] },
	fit: { title: 't', caption: 'c', parts: [{ name: 'a-skill', lines: ['l'], skill: true }, { name: 'A tool', lines: ['l'] }] },
	useCases: [{ ask: 'a', get: 'g' }, { ask: 'a2', get: 'g2' }],
	workflow: ['one', 'two']
});

test('checkShowcase keeps explainer sections and allows no howItWorks or inAction', () => {
	const out = checkShowcase(explainer(), 'x');
	assert.equal(out.howItWorks, null);
	assert.deepEqual(out.inAction, []);
	assert.deepEqual(out.operation.steps[0], { name: 's', lines: [], where: null, gate: null, icon: null });
	assert.equal(out.model.layers[0].ownerNote, null);
	assert.equal(out.fit.parts[0].skill, true);
	assert.equal(out.useCases.length, 2);
});

test('checkShowcase keeps two or three highlights and refuses others', () => {
	const two = [{ title: 'Nothing lost', line: 'Work reaches the repos first.' }, { title: 'Asks first', line: 'Deletes only what you approve.' }];
	assert.equal(checkShowcase(explainer(), 'x').highlights, null);
	assert.deepEqual(checkShowcase({ ...explainer(), highlights: two }, 'x').highlights, two);
	assert.throws(() => checkShowcase({ ...explainer(), highlights: [two[0]] }, 'x'), /2 to 3/);
	assert.throws(() => checkShowcase({ ...explainer(), highlights: [...two, ...two] }, 'x'), /2 to 3/);
	assert.throws(() => checkShowcase({ ...explainer(), highlights: [{ title: 't'.repeat(41), line: 'l' }, two[1]] }, 'x'), /printable/);
	assert.throws(() => checkShowcase({ ...explainer(), highlights: [{ title: 't', line: 'l'.repeat(101) }, two[1]] }, 'x'), /printable/);
});

test('checkShowcase enforces explainer limits', () => {
	const bad = (edit) => {
		const data = explainer();
		edit(data);
		return () => checkShowcase(data, 'x');
	};
	assert.throws(bad((d) => (d.model.layers[0].name = 'n'.repeat(37))), /printable/);
	assert.throws(bad((d) => (d.model.layers[0].accent = true)), /more than one accent/);
	assert.throws(bad((d) => (d.operation.steps = [{ name: 's' }])), /2 to 5/);
	assert.throws(bad((d) => (d.operation.reads[0].lines = ['l'.repeat(33)])), /printable/);
	assert.throws(bad((d) => (d.useCases = [{ ask: 'a', get: 'g' }])), /2 to 6/);
});

test('checkFits refuses a fit part marked as a skill that is not in the catalog', () => {
	const shown = { name: 'b-skill', showcase: checkShowcase(explainer(), 'b-skill') };
	assert.doesNotThrow(() => checkFits([shown, { name: 'a-skill', showcase: null }]));
	assert.throws(() => checkFits([shown]), /fit part a-skill is not a catalog skill/);
});

const explained = () => ({
	value: 'Saves time.',
	model: { title: 'Map', heads: { name: 'Item', owner: 'How it moves' }, layers: [{ name: 'A', holds: 'to x', owner: 'PR' }, { name: 'B', holds: 'to y', owner: 'Owner' }] },
	operation: {
		title: 'Steps',
		reads: [{ name: 'Repo', lines: ['files'], step: 1 }],
		steps: [{ name: 'Audit', where: 'on the machine' }, { name: 'Move', gate: "Owner's yes", lines: ['by PR'] }],
		outputs: [{ name: 'PRs', lines: ['one per repo'], step: 2 }, { name: 'Report', lines: ['sizes'] }]
	},
	fit: { title: 'Around it', parts: [{ name: 'Tool', lines: ['runs it'], relation: 'hands-to' }, { name: 'Other', lines: ['x'] }] },
	workflow: ['One', 'Two']
});

test('checkShowcase keeps heads, step places and gates, connector steps and fit relation labels', () => {
	const out = checkShowcase(explained(), 'x');
	assert.deepEqual(out.model.heads, { name: 'Item', owner: 'How it moves' });
	assert.deepEqual(out.operation.steps.map((s) => [s.where, s.gate]), [['on the machine', null], [null, "Owner's yes"]]);
	assert.deepEqual(out.operation.reads.map((b) => b.step), [1]);
	assert.deepEqual(out.operation.outputs.map((b) => b.step), [2, null]);
	assert.deepEqual(out.fit.parts.map((p) => p.relation), ['hands to', null]);
	const plain = explained();
	delete plain.model.heads;
	assert.equal(checkShowcase(plain, 'x').model.heads, null);
});

test('checkShowcase refuses bad heads, steps and relations', () => {
	const bad = (edit) => {
		const data = explained();
		edit(data);
		return () => checkShowcase(data, 'x');
	};
	assert.throws(bad((d) => (d.model.heads.owner = 'x'.repeat(25))), /heads.owner/);
	assert.throws(bad((d) => (d.operation.reads[0].step = 3)), /step number from 1 to 2/);
	assert.throws(bad((d) => (d.operation.outputs[0].step = 1.5)), /step number/);
	assert.throws(bad((d) => (d.operation.steps[0].gate = 'x'.repeat(31))), /gate/);
	assert.throws(bad((d) => (d.fit.parts[0].relation = 'toString')), /must be one of/);
});

test('checkShowcase keeps example tools on reads and outputs on one line, and drops adapters', () => {
	const data = explained();
	data.operation.reads[0].tools = ['GitHub', 'GitLab'];
	data.adapters = { title: 'gone', roles: [] };
	const out = checkShowcase(data, 'x');
	assert.deepEqual(out.operation.reads[0].tools, ['GitHub', 'GitLab']);
	assert.equal(out.operation.outputs[0].tools, null);
	assert.equal('adapters' in out, false);
	data.operation.reads[0].tools = [];
	assert.throws(() => checkShowcase(data, 'x'), /1 to 3/);
	data.operation.reads[0].tools = ['Defect Drainer', 'GitHub Issues', 'Jira'];
	assert.throws(() => checkShowcase(data, 'x'), /one line/);
});

test('checkShowcase keeps known icons on steps and side boxes, and refuses others', () => {
	const data = explained();
	data.operation.steps[0].icon = 'machine';
	data.operation.reads[0].icon = 'repo';
	const out = checkShowcase(data, 'x');
	assert.equal(out.operation.steps[0].icon, 'machine');
	assert.equal(out.operation.reads[0].icon, 'repo');
	assert.equal(out.operation.outputs[0].icon, null);
	data.operation.outputs[0].icon = 'rocket';
	assert.throws(() => checkShowcase(data, 'x'), /outputs\[0\]\.icon must be one of/);
});

const PIN = 'a'.repeat(40);
const row = (over = {}) => ({
	name: 'postiz', version: '0.1.0', official: false, status: 'live', source: 'github:gitroomhq/postiz-agent', path: 'skills/postiz',
	commit: PIN, license: 'AGPL-3.0', author: 'gitroomhq', tags: ['marketing'], summary: 'Schedule  posts.', requires: 'Postiz account',
	files: { 'SKILL.md': 'sha256-x', 'ref/api.md': 'sha256-y' }, ...over
});

test('cloudSkills keeps live rows the registry lacks, read from their own repository and commit', () => {
	const seen = [];
	const out = cloudSkills(
		{ v: 1, skills: [row(), row({ name: 'waiting', status: 'superseded' }), row({ name: 'landing-page' })] },
		new Set(['landing-page']),
		(skill) => (seen.push(skill), DATES)
	);
	assert.deepEqual(out.skills.map((s) => s.name), ['postiz']);
	assert.deepEqual(seen, [{ repo: 'gitroomhq/postiz-agent', commit: PIN, path: 'skills/postiz', files: ['SKILL.md', 'ref/api.md'] }]);
	assert.deepEqual(out.skills[0], {
		name: 'postiz', version: '0.1.0', source: { repo: 'gitroomhq/postiz-agent', commit: PIN }, tags: ['marketing'], description: 'Schedule posts.',
		path: 'skills/postiz', files: ['SKILL.md', 'ref/api.md'], ...DATES, origin: { official: false, author: 'gitroomhq', license: 'AGPL-3.0' },
		requires: 'Postiz account', showcase: null
	});
	// A longer requires (HyperFrames lists its tools) is kept in full for the page and llms.txt.
	const note = 'Node 22.19+, FFmpeg, npm; install with hyperframes-cli and hyperframes-registry';
	const long = cloudSkills({ v: 1, skills: [row({ requires: note })] }, new Set(), () => DATES);
	assert.equal(long.skills[0].requires, note);
	assert.deepEqual(long.droppedRequires, []);
	// One that is not plain text, or too long, is left out and named, never shown cut.
	for (const bad of ['<b>Node</b>', 'a\nb', 'x'.repeat(201), 42]) {
		const dropped = cloudSkills({ v: 1, skills: [row({ requires: bad })] }, new Set(), () => DATES);
		assert.equal(dropped.skills[0].requires, null, JSON.stringify(bad));
		assert.deepEqual(dropped.droppedRequires, ['postiz']);
	}
	assert.equal(cloudSkills({ v: 1, skills: [row({ requires: 'x'.repeat(200) })] }, new Set(), () => DATES).skills[0].requires, 'x'.repeat(200));
});

test('cloudSkills takes an official skill with its stored SKILL.md and its showcase', () => {
	const long = 'Uses 主色 primary. ' + 'word '.repeat(150) + 'end.';
	const text = Buffer.from(`---\nname: demo\ndescription: ${long}\n---\n`);
	const integrity = `sha256-${createHash('sha256').update(text).digest('base64')}`;
	const official = row({ name: 'demo', official: true, source: 'github:more-than-code/skill-forge', path: 'inventory/skills/demo', author: 'Skill Forge', license: 'Apache-2.0', summary: 'Cut…', files: { 'SKILL.md': integrity } });
	const get = (/** @type {any} */ body) => cloudSkills({ v: 1, skills: [official, row(), { ...official, name: 'gone', status: 'retired' }] }, new Set(), () => DATES, () => body, (name) => (name === 'demo' ? showcase() : null)).skills;
	const [demo, postiz] = get(text);
	assert.equal(demo.description, long.replace('主色 ', ''));
	assert.deepEqual(demo.origin, { official: true, author: 'Skill Forge', license: 'Apache-2.0' });
	assert.deepEqual(demo.source, { repo: 'more-than-code/skill-forge', commit: PIN });
	assert.equal(demo.showcase.value, 'Saves time.');
	assert.equal(postiz.showcase, null);
	assert.throws(() => get(Buffer.from('changed')), /does not match the catalog's hash/);
});

test('inPublicCopy points a skill published in SKF Cloud at the public copy, once the copy has exactly its files', () => {
	const hash = (/** @type {string} */ text) => `sha256-${createHash('sha256').update(text).digest('base64')}`;
	const published = row({ name: 'demo', official: true, source: 'skill-forge', path: 'demo', commit: '', files: { 'SKILL.md': hash('New.'), 'a/b.md': hash('B.') } });
	const copyOf = (/** @type {Record<string, string>} */ files) => ({
		commit: PIN,
		files: (/** @type {string} */ path) => (path === 'skills/demo' ? Object.keys(files) : []),
		read: (/** @type {string} */ path) => Buffer.from(files[path.slice('skills/demo/'.length)])
	});
	const found = inPublicCopy(published, copyOf({ 'SKILL.md': 'New.', 'a/b.md': 'B.' }));
	assert.deepEqual([found.source, found.commit, found.path], ['github:more-than-code/skill-forge-skills', PIN, 'skills/demo']);
	for (const behind of [{ 'SKILL.md': 'Old.', 'a/b.md': 'B.' }, { 'SKILL.md': 'New.' }, { 'SKILL.md': 'New.', 'a/b.md': 'B.', 'c.md': 'C.' }]) {
		assert.throws(() => inPublicCopy(published, copyOf(behind)), /does not hold demo .* yet/);
	}
	for (const other of [row(), row({ name: 'demo', official: true, commit: PIN }), { ...published, status: 'retired' }]) {
		assert.equal(inPublicCopy(other, copyOf({})), other);
	}
});

test('showcase/ holds exactly the showcases and images the snapshot shows', () => {
	const snapshot = JSON.parse(readFileSync(new URL('../src/lib/catalog.json', import.meta.url), 'utf8'));
	const dir = fileURLToPath(new URL('../showcase/', import.meta.url));
	assert.deepEqual(readdirSync(dir).sort(), snapshot.skills.filter((s) => s.showcase).map((s) => s.name));
	for (const s of snapshot.skills.filter((s) => s.showcase)) {
		assert.deepEqual(checkShowcase(JSON.parse(readFileSync(join(dir, s.name, 'showcase.json'), 'utf8')), s.name), s.showcase, `${s.name}: run pnpm catalog`);
		const images = s.showcase.inAction.filter((i) => i.kind === 'image').map((i) => i.file);
		assert.deepEqual(readdirSync(join(dir, s.name)).sort(), [...images, 'showcase.json'].sort(), s.name);
	}
});

test('cloudSkills takes a skill declared by its full name, beside a registry skill of the same short name', () => {
	const names = ['acme/landing-page', 'acme.github/widget', `${'a'.repeat(39)}.github/${'b'.repeat(64)}`];
	const out = cloudSkills({ v: 1, skills: names.map((name) => row({ name })) }, new Set(['landing-page']), () => DATES);
	assert.deepEqual(out.skills.map((s) => s.name), names);
	for (const name of names) assert.match(name, PATTERNS.SKILL_NAME);
});

test('cloudSkills refuses an answer or row the site could not show safely', () => {
	const one = (over) => cloudSkills({ v: 1, skills: [row(over)] }, new Set(), () => DATES);
	assert.throws(() => cloudSkills({ v: 2, skills: [] }, new Set(), () => DATES), /not a v1 catalog/);
	for (const name of ['<b>', 'acme/', '/widget', 'acme/widget/more', '../widget', 'acme/..', 'Acme/widget', '-acme/widget', 'acme-/widget', 'a--b/widget', 'acme.gitlab/widget', '.github/widget', `${'a'.repeat(40)}/widget`]) {
		assert.throws(() => one({ name }), /bad skill name/, name);
	}
	assert.throws(() => one({ version: '1.0' }), /bad version/);
	assert.throws(() => one({ source: 'gitlab:x/y' }), /not from GitHub/);
	assert.throws(() => one({ commit: 'main' }), /bad commit/);
	assert.throws(() => one({ path: '../etc' }), /bad path/);
	assert.throws(() => one({ files: { 'README.md': 'x' } }), /no SKILL.md/);
	assert.throws(() => one({ files: { 'SKILL.md': 'x', '../x': 'y' } }), /bad file/);
	assert.throws(() => one({ tags: ['../x'] }), /bad tag/);
	assert.throws(() => one({ author: '<script>' }), /bad author/);
	assert.throws(() => one({ summary: '' }), /no summary/);
	assert.throws(() => one({ summary: 'Uses 主色 only 安静' }), /CJK/);
	assert.throws(() => cloudSkills({ v: 1, skills: [row()] }, new Set(), () => ({ added: DATES.updated, updated: DATES.added })), /bad added\/updated/);
});

test('skillDates reads history at the given commit, not HEAD', () => {
	const repo = mkdtempSync(join(tmpdir(), 'dates-rev-'));
	const git = (...args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', env: { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.com', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.com' } }).trim();
	try {
		git('init', '-q');
		mkdirSync(join(repo, 's'));
		writeFileSync(join(repo, 's/SKILL.md'), 'one');
		git('add', '.');
		execFileSync('git', ['-C', repo, 'commit', '-qm', 'add'], { env: { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.com', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.com', GIT_COMMITTER_DATE: '2026-01-01T00:00:00Z' } });
		const pin = git('rev-parse', 'HEAD');
		writeFileSync(join(repo, 's/SKILL.md'), 'two');
		execFileSync('git', ['-C', repo, 'commit', '-qam', 'change'], { env: { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.com', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.com', GIT_COMMITTER_DATE: '2026-03-01T00:00:00Z' } });
		// Compare instants: git prints UTC as +00:00 or Z, depending on its version.
		const at = (dates) => ({ added: Date.parse(dates.added), updated: Date.parse(dates.updated) });
		assert.deepEqual(at(skillDates(repo, 's', ['SKILL.md'], pin)), { added: Date.parse('2026-01-01T00:00:00Z'), updated: Date.parse('2026-01-01T00:00:00Z') });
		assert.equal(Date.parse(skillDates(repo, 's', ['SKILL.md']).updated), Date.parse('2026-03-01T00:00:00Z'));
	} finally {
		rmSync(repo, { recursive: true, force: true });
	}
});
