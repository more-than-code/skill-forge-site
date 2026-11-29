// Facts about the build itself, read once at build time (server side only).
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * The committer date of this repository's HEAD: the last change of any kind (pages, docs, tests).
 * Git runs from this module's own folder (wherever the build bundles it), and the repository it
 * finds must be this one (its package.json names skill-forge-site), so a build nested in another
 * repository never reports that repository's date. Null, with a warning, otherwise.
 */
function lastChange() {
	const here = fileURLToPath(new URL('.', import.meta.url));
	const git = (/** @type {string} */ dir, /** @type {string[]} */ ...args) =>
		execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
	try {
		const root = git(here, 'rev-parse', '--show-toplevel');
		if (JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).name !== 'skill-forge-site') {
			throw new Error(`${root} is not the skill-forge-site repository`);
		}
		const iso = git(root, 'log', '-1', '--format=%cI');
		if (Number.isNaN(Date.parse(iso))) throw new Error(`unreadable date ${JSON.stringify(iso)}`);
		return iso;
	} catch (error) {
		console.warn(`site: no last-change date for the footer (${error instanceof Error ? error.message : error})`);
		return null;
	}
}

export const SITE_UPDATED = lastChange();
