<script lang="ts">
	import Head from '$lib/Head.svelte';
	import SearchResults from '$lib/SearchResults.svelte';
	import { catalog } from '$lib/catalog';
</script>

<!-- /search.js searches /search-index.json in the browser (it also runs on /skills). -->
<Head
	title="Search · Skill Forge Cloud"
	description="Search the Skill Forge public catalog: skills, tags, groups and pages."
	path="/search"
/>
<svelte:head>
	<script src="/search.js" defer></script>
</svelte:head>

<h1>Search</h1>

<form id="search-form" class="search-form" role="search" action="/search" method="get" hidden>
	<label for="search-q">Search skills, tags, groups and pages</label>
	<div class="row">
		<input id="search-q" name="q" type="search" autocomplete="off" spellcheck="false" placeholder="for example: security, release, flutter" />
		<button class="button primary" type="submit">Search</button>
	</div>
</form>

<SearchResults />

<div id="search-fallback" class="panel fallback">
	<p>Search runs in your browser and needs JavaScript. You can still find every skill:</p>
	<ul>
		<li><a href="/skills">All {catalog.counts.skills} skills, by group</a></li>
		<li><a href="/skills#tags">By tag</a></li>
	</ul>
</div>

<style>
	.search-form label {
		display: block;
		font-weight: var(--fw-bold);
		margin-bottom: var(--space-2);
	}

	.row {
		display: flex;
		gap: var(--space-2);
		flex-wrap: wrap;
	}

	input {
		flex: 1 1 16rem;
		min-height: 44px;
		padding: 0 var(--space-3);
		font: inherit;
		color: var(--ink);
		background: var(--surface);
		border: 1px solid var(--line-strong);
		border-radius: var(--r-md);
	}

	input:focus-visible {
		outline: var(--focus-width) solid var(--focus);
		outline-offset: var(--focus-offset);
	}

	.fallback {
		padding: var(--space-4) var(--space-5);
	}

	.fallback p {
		margin-top: 0;
	}
</style>
