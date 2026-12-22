// Regenerates src/lib/catalog.json, the snapshot of the public catalog the site is built from.
//
//   pnpm catalog <path to a clean more-than-code/skill-forge checkout> [--cloud <url or file>]
//
// Third-party skills come from SKF Cloud's public catalog (GET /catalog/v1/skills, no token; skill-forge
// issue #190): its live third-party rows the registry lacks, each with dates from its author's history at the
// pinned commit. --cloud reads another catalog URL or a saved answer (a file), for tests and offline refreshes.
//
// The build never fetches anything: it reads only the committed snapshot, so a deploy is
// reproducible from its commit. The snapshot records the skill-forge commit it came from.
// Refresh it from the commit you want published (normally skill-forge main).
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CLOUD_CATALOG_URL, buildCatalog, checkImage, cloudSkills, repoLicense, frontmatterDescription, skillDates, trackedBlob } from './catalog-lib.mjs';

const [root, flag, cloudArg] = process.argv.slice(2);
if (!root || (flag !== undefined && (flag !== '--cloud' || !cloudArg))) {
	console.error('usage: pnpm catalog <path to a skill-forge checkout> [--cloud <catalog url or file>]');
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

/** showcase/<name>/showcase.json at HEAD, if committed as a regular file; buildCatalog checks its content. */
function readShowcase(/** @type {string} */ name) {
	const bytes = trackedBlob(repo, `showcase/${name}/showcase.json`);
	return bytes === null ? null : JSON.parse(bytes.toString('utf8'));
}

const registry = JSON.parse(readFileSync(join(repo, 'registry.json'), 'utf8'));
const licenseBytes = trackedBlob(repo, 'LICENSE');
if (licenseBytes === null) throw new Error('catalog: LICENSE is not a committed regular file');
const catalog = buildCatalog(registry, (skill) => {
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
		files,
		showcase: readShowcase(skill.name)
	};
}, repoLicense(licenseBytes.toString('utf8')));

// Third-party skills from SKF Cloud. Each author's repository is cloned once, without file contents, to
// read the skill's history at its pinned commit; nothing from it reaches the snapshot but dates.
async function readCloud() {
	if (!/^https?:\/\//.test(cloud)) return JSON.parse(readFileSync(cloud, 'utf8'));
	// curl, not fetch: it honours HTTPS_PROXY, as git does.
	return JSON.parse(execFileSync('curl', ['-fsSL', '--max-time', '30', cloud], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }));
}
const authors = mkdtempSync(join(tmpdir(), 'catalog-authors-'));
const cloned = new Map();
function authorRepo(/** @type {string} */ repo) {
	if (!cloned.has(repo)) {
		const dir = join(authors, repo.replace('/', '__'));
		execFileSync('git', ['clone', '--quiet', '--filter=blob:none', '--no-checkout', `https://github.com/${repo}.git`, dir], { stdio: 'inherit' });
		cloned.set(repo, dir);
	}
	return cloned.get(repo);
}
let third;
try {
	third = cloudSkills(await readCloud(), new Set(catalog.skills.map((skill) => skill.name)), ({ repo, commit, path, files }) =>
		skillDates(authorRepo(repo), path, files, commit)
	);
} finally {
	rmSync(authors, { recursive: true, force: true });
}
for (const name of third.droppedRequires) console.warn(`catalog: ${name}'s requires is not plain text of up to 200 characters; left out`);
catalog.skills = [...catalog.skills, ...third.skills].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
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
			const bytes = trackedBlob(repo, rel);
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
	// Where the third-party skills came from (their own source and commit are on each skill).
	// readAt: when the catalog was read, so the Site's "as of" date counts skills approved after the registry commit.
	cloud: { url: /^https?:\/\//.test(cloud) ? cloud : 'file', readAt: new Date().toISOString().replace(/\.\d+Z$/, 'Z'), skills: third.skills.length },
	...catalog
};

const out = fileURLToPath(new URL('../src/lib/catalog.json', import.meta.url));
writeFileSync(out, JSON.stringify(snapshot, null, '\t') + '\n');
console.log(`catalog: ${catalog.skills.length} skills from ${snapshot.source.commit}, ${third.skills.length} of them from the SKF Cloud catalog`);
