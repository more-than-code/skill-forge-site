<script lang="ts">
	import { WayBack } from '@more-than-code/product-kit-site';
	import Head from '$lib/Head.svelte';
	import Showcase from '$lib/Showcase.svelte';
	import { formatDate, requiresIsShort, requiresOf, showcaseOf, skillFileUrl } from '$lib/catalog';
	import { keepCommands, tryOncePrompt } from '$lib/links';
	import { skillLine } from '$lib/groups.js';

	let { data } = $props();
	const skill = $derived(data.skill);
	const showcase = $derived(showcaseOf(skill));
	const requires = $derived(requiresOf(skill));
	const manifest = $derived(`"${skill.name}": "^${skill.version}"`);
</script>

<Head title="{skill.name} · Skill Forge Cloud" description={skill.description} path="/skills/{skill.name}" />

<!-- What it is, then how to use it: the summary and the "Use it" box come first on every page, so a visitor
     can try or keep the skill without reading on. A showcase's key points, diagrams and detail follow, then
     where it fits and the full description. -->
<WayBack href="/skills" label="Skills" />
<h1>{skill.name} <span class="muted version">{skill.version}</span></h1>
<p class="summary">{skillLine(skill.name)}</p>
{#if requires && requiresIsShort(requires)}<p class="requires"><span class="chip">Requires {requires}</span></p>
{:else if requires}<p class="requires">Requires: {requires}</p>{/if}
<p class="muted dates">
	Added <time datetime={skill.added}>{formatDate(skill.added)}</time>
	{#if formatDate(skill.added) !== formatDate(skill.updated)}· Updated <time datetime={skill.updated}>{formatDate(skill.updated)}</time>{/if}
</p>

<section class="use panel" aria-labelledby="use-title">
	<h2 id="use-title">Use it</h2>
	<div class="ways">
		<div class="way">
			<h3>Try it once</h3>
			<p>Paste this into your coding agent. It reads the skill and uses it for this one task; nothing is added to your repo.</p>
			<p class="paste" aria-label="Prompt to paste">{tryOncePrompt(skill.name)}</p>
			<p class="small"><a href="/skills/{skill.name}/llms.txt">What your agent reads (llms.txt)</a></p>
		</div>
		<div class="way">
			<h3>Keep it in your repo</h3>
			<p>Pinned in <code>skill-forge.json</code>, so every agent and teammate gets the same copy. Run in your repo (Node 18 or later):</p>
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<pre tabindex="0" aria-label="Commands"><code>{keepCommands(skill.name).join('\n')}</code></pre>
			<p class="small">Already use <code>skf</code>? Add <code>{manifest}</code> to <code>skills.dependencies</code> and run <code>skf sync</code>.</p>
		</div>
	</div>
</section>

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
	<Showcase name={skill.name} {showcase} />

	<details class="full">
		<summary><h2>Full description</h2></summary>
		<p class="description">{skill.description}</p>
	</details>
	{@render origin()}
{:else}
	<h2>Full description</h2>
	<p class="description">{skill.description}</p>
	{@render origin()}
{/if}

<h2>Files</h2>
<ul>
	{#each skill.files as file (file)}
		<li><a class="tap" href={skillFileUrl(skill, file)}><code>{file}</code></a></li>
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

	.use {
		padding: var(--space-5);
		margin: var(--space-5) 0 var(--space-6);
	}

	.use h2 {
		margin-top: 0;
	}

	.ways {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr));
		gap: var(--space-5);
	}

	.way {
		min-width: 0;
	}

	.way h3 {
		margin: 0 0 var(--space-2);
	}

	.way p {
		margin: 0 0 var(--space-3);
		color: var(--ink-2);
	}

	/* No copy button on a page without JavaScript: one click selects the whole prompt. */
	.paste {
		user-select: all;
		font-family: var(--font-mono);
		font-size: var(--fs-sm);
		overflow-wrap: anywhere;
		padding: var(--space-3) var(--space-4);
		background: var(--surface-2);
		border-radius: var(--r-md);
	}

	.way .paste {
		color: var(--ink);
	}

	.way pre {
		margin: 0 0 var(--space-3);
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}

	.small {
		font-size: var(--fs-sm);
	}

	.full summary {
		cursor: pointer;
		min-height: 44px;
	}

	.full summary h2 {
		display: inline;
	}
</style>
