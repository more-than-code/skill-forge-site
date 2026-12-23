<script lang="ts">
	import Head from '$lib/Head.svelte';
	import SkillList from '$lib/SkillList.svelte';
	import SearchResults from '$lib/SearchResults.svelte';
	import GroupIcon from '$lib/GroupIcon.svelte';
	import { catalog, changeLabel, formatDate, recentSkills, snapshotDate, tagCounts } from '$lib/catalog';
	import { groupSkills } from '$lib/groups.js';

	const groups = groupSkills(catalog.skills);
</script>

<Head
	title="Skills · Skill Forge Cloud"
	description="Every skill in the Skill Forge public catalog, grouped by what it is for, with its version and a one-line summary."
	path="/skills"
/>
<!-- /search.js lists matches under the field as you type and shows the form; without it, the groups and tags below. -->
<svelte:head>
	<script src="/search.js" defer></script>
</svelte:head>

<h1>Skills</h1>
<p class="muted">
	{catalog.counts.skills} skills in the public catalog, as of {snapshotDate()}, grouped by what they are for.
</p>

<form id="search-form" class="find" role="search" action="/skills" method="get" hidden>
	<label class="visually-hidden" for="search-q">Search skills</label>
	<input id="search-q" name="q" type="search" autocomplete="off" spellcheck="false" placeholder="Search skills, tags and groups" />
	<button class="button" type="submit">Search</button>
</form>
<SearchResults />

<section class="recent" aria-labelledby="recent">
	<h2 id="recent">Recently added or updated</h2>
	<ul role="list">
		{#each recentSkills(5) as skill (skill.name)}
			<li>
				<a class="tap" href="/skills/{skill.name}">{skill.name}</a>
				<span class="muted">{changeLabel(skill)} <time datetime={skill.updated}>{formatDate(skill.updated)}</time></span>
			</li>
		{/each}
	</ul>
</section>

<nav class="jump" aria-label="Skill groups">
	{#each groups as { group, skills } (group.id)}
		<a href="#{group.id}"><GroupIcon id={group.id} size={16} />{group.title}<span class="count">{skills.length}</span></a>
	{/each}
</nav>

{#each groups as { group, skills } (group.id)}
	<section class="group" aria-labelledby={group.id}>
		<header>
			<span class="tile"><GroupIcon id={group.id} size={22} /></span>
			<div>
				<h2 id={group.id}>{group.title} <span class="count">{skills.length}</span></h2>
				<p class="muted">{group.blurb}</p>
			</div>
		</header>
		<SkillList {skills} />
	</section>
{/each}

<details class="by-tag" id="tags">
	<summary>Browse by tag</summary>
	<p class="tags">
		{#each tagCounts() as { tag } (tag)}
			<a class="chip" href="/tags/{tag}">{tag}</a>
		{/each}
	</p>
</details>

<style>
	.recent {
		margin-top: var(--space-5);
	}

	.recent h2 {
		font-size: var(--fs-md);
		margin: 0 0 var(--space-2);
	}

	.recent ul {
		list-style: none;
		padding: 0;
		margin: 0;
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2) var(--space-5);
		font-size: var(--fs-sm);
	}

	.recent a {
		font-weight: var(--fw-bold);
		margin-right: var(--space-1);
	}

	.find {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
		margin-top: var(--space-4);
		max-width: 40rem;
	}

	.find[hidden] {
		display: none;
	}

	.find input {
		flex: 1 1 14rem;
		min-height: 44px;
		padding: 0 var(--space-3);
		font: inherit;
		color: var(--ink);
		background: var(--surface);
		border: 1px solid var(--line-strong);
		border-radius: var(--r-md);
	}

	.find input:focus-visible {
		outline: var(--focus-width) solid var(--focus);
		outline-offset: var(--focus-offset);
	}

	.jump {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
		margin: var(--space-5) 0 var(--space-6);
	}

	.jump a {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
		min-height: 36px; /* off-scale: a comfortable target for a jump link */
		padding: 0 var(--space-3);
		border-radius: var(--r-md);
		background: var(--surface);
		box-shadow: var(--edge);
		outline: 1px solid transparent;
		color: var(--ink);
		font-size: var(--fs-sm);
		text-decoration: none;
	}

	@media (max-width: 640px) {
		.jump a {
			min-height: 44px; /* off-scale: touch target */
		}
	}

	.jump a:hover {
		background: var(--surface-2);
	}

	.count {
		color: var(--ink-2);
		font-size: var(--fs-sm);
		font-weight: var(--fw-regular);
	}

	.group {
		margin-bottom: var(--space-7);
		scroll-margin-top: var(--space-4);
	}

	.group header {
		display: flex;
		gap: var(--space-3);
		align-items: flex-start;
		margin-bottom: var(--space-3);
	}

	.tile {
		display: inline-grid;
		place-items: center;
		width: 40px;
		height: 40px;
		border-radius: var(--r-md);
		background: var(--accent-wash);
		color: var(--accent-ink);
		flex: none;
	}

	.group h2 {
		margin: 0;
		font-size: var(--fs-xl);
	}

	.group header p {
		margin: var(--space-1) 0 0;
	}

	.by-tag summary {
		cursor: pointer;
		min-height: 44px;
		display: flex;
		align-items: center;
		font-weight: var(--fw-bold);
		color: var(--accent-ink);
	}

	.tags {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
	}
</style>
