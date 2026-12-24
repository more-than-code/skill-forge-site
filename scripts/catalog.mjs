// Regenerates src/lib/catalog.json, the snapshot of the public catalog the site is built from.
//
//   pnpm catalog <path to a clean more-than-code/skill-forge checkout> [--cloud <url>]
//
// Skills come from SKF Cloud's public catalog (GET /catalog/v1/skills, no token): the official ones
// (skill-forge-cloud issue #163) and the third-party ones (skill-forge issue #190), each with dates from its
// repository's history at the pinned commit. --cloud reads another catalog URL.
// The checkout gives the counts of the other artifacts, and the third-party copies still in its inventory.
// Showcases are this repository's own: showcase/<skill>/, read from the commit.
//
// The build never fetches anything: it reads only the committed snapshot, so a deploy is
// reproducible from its commit. The snapshot records the skill-forge commit it came from.
// Refresh it from the commit you want published (normally skill-forge main).
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CLOUD_CATALOG_URL, COPY_REPO, buildCatalog, checkFits, checkImage, cloudSkills, inPublicCopy, repoLicense, frontmatterDescription, skillDates, trackedBlob } from './catalog-lib.mjs';

const [root, flag, cloudArg] = process.argv.slice(2);
if (!root || (flag !== undefined && (flag !== '--cloud' || !/^https?:\/\//.test(cloudArg ?? '')))) {
	console.error('usage: pnpm catalog <path to a skill-forge checkout> [--cloud <catalog url>]');
	process.exit(2);
}
const cloud = cloudArg ?? CLOUD_CATALOG_URL;
const repo = resolve(root);
const git = (/** @type {string[]} */ ...args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8' }).trim();

// Added and updated dates come from the skill's history, so a shallow clone would get them wrong.
if (git('rev-parse', '--is-shallow-repository') === 'true') {
	console.error(`catalog: ${repo} is a shallow clone; run git fetch --unshallow there first`);
	process.exit(1);
}
if (git('status', '--porcelain') !== '') {
	console.error(`catalog: ${repo} has uncommitted changes; use a clean checkout`);
	process.exit(1);
}

const site = fileURLToPath(new URL('..', import.meta.url));

/** This repository's showcase/<name>/showcase.json at HEAD, if committed as a regular file; cloudSkills checks its content. */
function readShowcase(/** @type {string} */ name) {
	const bytes = trackedBlob(site, `showcase/${name}/showcase.json`);
	return bytes === null ? null : JSON.parse(bytes.toString('utf8'));
}

const registry = JSON.parse(readFileSync(join(repo, 'registry.json'), 'utf8'));
const licenseBytes = trackedBlob(repo, 'LICENSE');
if (licenseBytes === null) throw new Error('catalog: LICENSE is not a committed regular file');
const copies = registry.skills.filter((/** @type {any} */ skill) => skill.upstream !== undefined);
const catalog = buildCatalog({ ...registry, skills: copies }, (skill) => {
	// buildCatalog has already checked skill.path against inventory/skills/<name>. Only tracked files
	// are listed, so nothing git-ignored in the checkout can reach the public snapshot.
	const files = git('ls-files', '-z', '--', skill.path)
		.split('\0')
		.filter(Boolean)
		.map((file) => file.slice(skill.path.length + 1))
		.sort();
	return {
		...skillDates(repo, skill.path, files),
		description: frontmatterDescription(readFileSync(join(repo, skill.path, 'SKILL.md'), 'utf8')),
		files
	};
}, repoLicense(licenseBytes.toString('utf8')));

// Skills from SKF Cloud. Each repository is cloned once, without file contents, to read a skill's history
// at its pinned commit; nothing from it reaches the snapshot but dates.
function readCloud(/** @type {string} */ url) {
	// curl, not fetch: it honours HTTPS_PROXY, as git does.
	return JSON.parse(execFileSync('curl', ['-fsSL', '--retry', '3', '--max-time', '30', url], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }));
}
/** The stored SKILL.md of an official skill; cloudSkills checks it against the catalog's hash. */
function readText(/** @type {any} */ row) {
	const file = readCloud(`${cloud}/${[row.namespace, row.short_name, row.version].map(encodeURIComponent).join('/')}`).files?.['SKILL.md'];
	if (typeof file?.content !== 'string') throw new Error(`catalog: SKF Cloud has no text for ${row.name} ${row.version}`);
	return Buffer.from(file.content, 'base64');
}
const authors = mkdtempSync(join(tmpdir(), 'catalog-authors-'));
// The checkout already has the official skills' history.
const cloned = new Map([['more-than-code/skill-forge', repo]]);
function authorRepo(/** @type {string} */ repo) {
	if (!cloned.has(repo)) {
		const dir = join(authors, repo.replace('/', '__'));
		execFileSync('git', ['clone', '--quiet', '--filter=blob:none', '--no-checkout', `https://github.com/${repo}.git`, dir], { stdio: 'inherit' });
		cloned.set(repo, dir);
	}
	return cloned.get(repo);
}
// The public copy of the official skills, cloned only when a skill published in SKF Cloud needs it.
const inCopy = (/** @type {string[]} */ ...args) => execFileSync('git', ['-C', authorRepo(COPY_REPO), ...args], { maxBuffer: 16 * 1024 * 1024 });
const copy = {
	get commit() { return inCopy('rev-parse', 'HEAD').toString().trim(); },
	files: (/** @type {string} */ path) => inCopy('ls-tree', '-r', '-z', '--name-only', 'HEAD', '--', `${path}/`).toString().split('\0').filter(Boolean).map((file) => file.slice(path.length + 1)),
	read: (/** @type {string} */ path) => inCopy('cat-file', 'blob', `HEAD:${path}`)
};
/** A skill's dates; one in the public copy was added when its first version was, there or in the registry before. */
function readDates(/** @type {{ repo: string, commit: string, path: string, files: string[] }} */ { repo: from, commit, path, files }) {
	const dates = skillDates(authorRepo(from), path, files, commit);
	const old = `inventory/${path}`;
	if (from !== COPY_REPO || git('log', '-1', '--format=%H', '--', `${old}/SKILL.md`) === '') return dates;
	const { added } = skillDates(repo, old, ['SKILL.md']);
	return Date.parse(added) < Date.parse(dates.added) ? { ...dates, added } : dates;
}
let listed;
try {
	const answer = readCloud(cloud);
	listed = cloudSkills(
		Array.isArray(answer?.skills) ? { ...answer, skills: answer.skills.map((/** @type {any} */ row) => inPublicCopy(row, copy)) } : answer,
		new Set(catalog.skills.map((skill) => skill.name)),
		readDates,
		readText,
		readShowcase
	);
} finally {
	rmSync(authors, { recursive: true, force: true });
}
for (const name of listed.droppedRequires) console.warn(`catalog: ${name}'s requires is not plain text of up to 200 characters; left out`);
catalog.skills = [...catalog.skills, ...listed.skills].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
checkFits(catalog.skills);
catalog.counts.skills = catalog.skills.length;

// Showcase images come from the commit, never through a link in the worktree. They are written to a
// fresh folder that replaces static/showcase/ only once every image has passed, so a failed refresh
// leaves the committed images and catalog.json as they were.
const imagesOut = fileURLToPath(new URL('../static/showcase/', import.meta.url));
const staging = mkdtempSync(join(tmpdir(), 'showcase-'));
try {
	for (const skill of catalog.skills) {
		for (const item of skill.showcase?.inAction ?? []) {
			if (item.kind !== 'image') continue;
			const rel = `showcase/${skill.name}/${item.file}`;
			const bytes = trackedBlob(site, rel);
			if (bytes === null) throw new Error(`catalog: ${rel} is not a committed regular file`);
			checkImage(bytes, rel);
			mkdirSync(join(staging, skill.name), { recursive: true });
			writeFileSync(join(staging, skill.name, item.file), bytes);
		}
	}
	rmSync(imagesOut, { recursive: true, force: true });
	cpSync(staging, imagesOut, { recursive: true });
} finally {
	rmSync(staging, { recursive: true, force: true });
}

const snapshot = {
	source: {
		repo: 'more-than-code/skill-forge',
		commit: git('rev-parse', 'HEAD'),
		committedAt: git('log', '-1', '--format=%cI')
	},
	// Where the skills with a source came from (their own source and commit are on each skill).
	// readAt: when the catalog was read, so the Site's "as of" date counts skills approved after the registry commit.
	cloud: { url: cloud, readAt: new Date().toISOString().replace(/\.\d+Z$/, 'Z'), skills: listed.skills.length },
	...catalog
};

const out = fileURLToPath(new URL('../src/lib/catalog.json', import.meta.url));
writeFileSync(out, JSON.stringify(snapshot, null, '\t') + '\n');
console.log(`catalog: ${catalog.skills.length} skills from ${snapshot.source.commit}, ${listed.skills.length} of them from the SKF Cloud catalog`);
