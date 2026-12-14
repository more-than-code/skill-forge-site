<!-- The status line and result list that /search.js fills as you type, with textContent only.
     Used by /search and /skills, the two pages that load the script. -->
<p id="search-status" class="muted" role="status" aria-live="polite"></p>
<ul id="search-results" class="results" role="list"></ul>

<style>
	.results {
		list-style: none;
		padding: 0;
		margin: 0;
		display: grid;
		gap: var(--space-2);
	}

	/* Rows are created by /search.js, so these rules reach them through :global. */
	.results :global(li) {
		padding: var(--space-3) var(--space-4);
		background: var(--surface);
		box-shadow: var(--edge);
		border-radius: var(--r-md);
	}

	.results :global(a) {
		font-weight: var(--fw-bold);
	}

	.results :global(.kind) {
		display: inline-block;
		min-width: 3.5rem;
		margin-right: var(--space-2);
		color: var(--ink-2);
		font-size: var(--fs-xs);
		text-transform: uppercase;
		letter-spacing: 0.04em;
	}

	.results :global(p) {
		margin: var(--space-1) 0 0;
		color: var(--ink-2);
		font-size: var(--fs-sm);
	}

</style>
