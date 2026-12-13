<script lang="ts">
	import Head from '$lib/Head.svelte';
	import Showcase from '$lib/Showcase.svelte';
	import { catalog, formatDate, showcaseOf } from '$lib/catalog';
	import { sourceUrl } from '$lib/links';
	import { skillLine } from '$lib/groups.js';

	let { data } = $props();
	const skill = $derived(data.skill);
	const showcase = $derived(showcaseOf(skill));
	const manifest = $derived(`"${skill.name}": "^${skill.version}"`);
</script>

<Head title="{skill.name} · Skill Forge Cloud" description={skill.description} path="/skills/{skill.name}" />

<!-- A page with a showcase reads in layers: what it is and the key points first, then the diagrams and the
     detail, then how to install it, related skills and the full description. Without one, the first screen
     is the one-line summary and the line to copy. -->
<p><a class="tap" href="/skills">All skills</a></p>
<h1>{skill.name} <span class="muted version">{skill.version}</span></h1>
<p class="summary">{skillLine(skill.name)}</p>
<p class="muted dates">
	Added <time datetime={skill.added}>{formatDate(skill.added)}</time>
	{#if formatDate(skill.added) !== formatDate(skill.updated)}· Updated <time datetime={skill.updated}>{formatDate(skill.updated)}</time>{/if}
</p>

{#snippet useIt()}
	<h2>Use it</h2>
	<p>Add it to <code>skills.dependencies</code> in your repo's <code>skill-forge.json</code>, then run <code>skf sync</code>:</p>
	<pre><code>{manifest}</code></pre>
{/snippet}

{#snippet origin()}
	<p class="tags">
		<span class="chip" class:official={skill.origin.official}>{skill.origin.official ? 'Official · by Skill Forge' : `By ${skill.origin.author}`}</span>
		<span class="chip">Licence: {skill.origin.license}</span>
	</p>

	{#if skill.tags.length > 0}
		<p class="tags">
			{#each skill.tags as tag (tag)}
				<a class="chip" href="/tags/{tag}">{tag}</a>
			{/each}
		</p>
	{/if}
{/snippet}

{#if showcase}
	<Showcase name={skill.name} {showcase}>
		{@render useIt()}
	</Showcase>

	<details class="full">
		<summary><h2>Full description</h2></summary>
		<p class="description">{skill.description}</p>
	</details>
	{@render origin()}
{:else}
	{@render useIt()}

	<h2>Full description</h2>
	<p class="description">{skill.description}</p>
	{@render origin()}
{/if}

<h2>Files</h2>
<ul>
	{#each skill.files as file (file)}
		<li><a class="tap" href={sourceUrl(catalog.source.commit, `${skill.path}/${file}`)}><code>{file}</code></a></li>
	{/each}
</ul>

<style>
	.version {
		font-size: var(--fs-md);
		font-weight: var(--fw-regular);
	}

	h1 {
		overflow-wrap: anywhere;
	}

	.dates {
		font-size: var(--fs-sm);
	}

	.summary {
		font-size: var(--fs-lg);
		max-width: 70ch;
	}

	.description {
		max-width: 70ch;
	}

	.tags {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
	}

	li {
		min-height: 32px;
	}

	.full summary {
		cursor: pointer;
		min-height: 44px;
	}

	.full summary h2 {
		display: inline;
	}
</style>
