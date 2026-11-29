// After `vite build`: make build/ plain HTML, CSS and assets (as in the Deploybot and Defect Drainer sites).
// With csr = false no page loads JavaScript, but SvelteKit still emits its client bundles,
// __data.json and version.json. They are build output only, so they are deleted here, with any
// directory left empty. tests/guard.build.mjs checks that no .js file and no <script> remain.
import { readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const build = fileURLToPath(new URL('../build', import.meta.url));

/** @param {string} dir */
function prune(dir) {
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		const path = join(dir, entry.name);
		if (entry.isDirectory()) {
			prune(path);
			if (readdirSync(path).length === 0) rmSync(path, { recursive: true });
		} else if (path === KEEP) {
			continue;
		} else if (entry.name.endsWith('.js') || entry.name === '__data.json' || entry.name === 'version.json') {
			rmSync(path);
		}
	}
}

// The one script the Site ships: static/search.js, loaded only by /search. Kept at the build root.
const KEEP = join(build, 'search.js');

prune(build);
console.log('site postbuild: pruned client bundles');
