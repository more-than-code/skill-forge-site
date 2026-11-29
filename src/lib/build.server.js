// Facts about the build itself, read once at build time (server side only).
import { execFileSync } from 'node:child_process';

/** The committer date of the Site commit being built, or null outside a git checkout. */
function commitDate() {
	try {
		const iso = execFileSync('git', ['log', '-1', '--format=%cI'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
		return Number.isNaN(Date.parse(iso)) ? null : iso;
	} catch {
		return null;
	}
}

export const SITE_UPDATED = commitDate();
