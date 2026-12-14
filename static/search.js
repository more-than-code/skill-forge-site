// Search for the Site, run in the browser. The only script the Site ships (tests/guard.build.mjs).
// It fetches the build-time index /search-index.json and lists matches as you type, on /search and on
// /skills (the elements in src/lib/SearchResults.svelte).
// Results are built as DOM nodes with textContent, never parsed as markup. Without this script,
// /search shows a fallback note and the Skills page's form opens /search.
(() => {
	const form = document.getElementById('search-form');
	const input = document.getElementById('search-q');
	const status = document.getElementById('search-status');
	const list = document.getElementById('search-results');
	const fallback = document.getElementById('search-fallback');
	if (!form || !input || !status || !list) return;
	if (fallback) fallback.hidden = true;
	form.hidden = false;

	// Field weights: name or title, tags, group, then the full description.
	const WEIGHTS = [8, 4, 3, 1];
	let index = [];

	const score = (entry, words) => {
		let total = 0;
		for (const word of words) {
			let best = 0;
			entry.keys.forEach((key, i) => {
				if (!key.includes(word)) return;
				const exact = i === 0 && key === word ? 4 : 0;
				best = Math.max(best, WEIGHTS[i] + exact);
			});
			if (best === 0) return 0; // every word must match somewhere
			total += best;
		}
		return total;
	};

	const render = () => {
		const query = input.value.trim().toLowerCase();
		const url = new URL(location.href);
		if (query) url.searchParams.set('q', input.value.trim());
		else url.searchParams.delete('q');
		history.replaceState(null, '', url);
		list.replaceChildren();
		if (!query) {
			status.textContent = `Type to search ${index.length} skills, tags, groups and pages.`;
			return;
		}
		const words = query.split(/\s+/).filter(Boolean);
		const hits = index
			.map((entry) => ({ entry, s: score(entry, words) }))
			.filter((hit) => hit.s > 0)
			.sort((a, b) => b.s - a.s || a.entry.title.localeCompare(b.entry.title))
			.slice(0, 50);
		status.textContent = hits.length === 0 ? `No results for "${input.value.trim().slice(0, 80)}".` : `${hits.length} result${hits.length === 1 ? '' : 's'}`;
		for (const { entry } of hits) {
			if (typeof entry.url !== 'string' || !/^\/(?![/\\])/.test(entry.url)) continue; // same-origin paths only
			const li = document.createElement('li');
			const kind = document.createElement('span');
			kind.className = 'kind';
			kind.textContent = entry.kind;
			const link = document.createElement('a');
			link.className = 'tap';
			link.href = entry.url;
			link.textContent = entry.title;
			const line = document.createElement('p');
			line.textContent = entry.line;
			li.append(kind, link, line);
			list.append(li);
		}
	};

	input.value = new URLSearchParams(location.search).get('q') ?? '';
	form.addEventListener('submit', (event) => {
		event.preventDefault();
		render();
	});
	input.addEventListener('input', render);
	status.textContent = 'Loading the index…';
	fetch('/search-index.json')
		.then((response) => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
		.then((data) => {
			index = Array.isArray(data) ? data : [];
			render();
		})
		.catch(() => {
			status.textContent = 'The search index did not load. Browse the skills by group or tag instead.';
		});
})();
