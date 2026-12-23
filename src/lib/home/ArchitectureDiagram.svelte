<!-- Components: where skills come from, the CLI, and where it writes. Paths match skill-forge dev. Once the console
     is live the source is Skill Forge Cloud's catalog (skill-forge-cloud docs/CATALOG.md); before, the git registry.
     Below 640 px the same boxes are stacked (StackedDiagram); keep the two in step. -->
<script lang="ts">
	import StackedDiagram from '$lib/StackedDiagram.svelte';

	let { cloudLive }: { cloudLive: boolean } = $props();
	const registry = ['registry.json', 'inventory/skills', 'inventory/agents', 'inventory/subagents', 'registry-lock.json'];
	const cloud = ['skill catalog', 'your private skills', 'skill usage', 'evaluations', 'MCP server · console'];
</script>

<figure class="figure wide">
	<svg class="diagram-wide" viewBox="0 0 640 {cloudLive ? 410 : 300}" role="img" aria-labelledby="arch-title arch-desc">
		<title id="arch-title">How Skill Forge is put together</title>
		<desc id="arch-desc">
			{#if cloudLive}
				Skill Forge Cloud holds the skill catalog, your private skills, usage and evaluations.
			{:else}
				A git registry with registry.json, the inventory and a lockfile.
			{/if}
			The skf CLI reads it and writes three places: your repository's manifest, lockfile and skill copies; each agent
			tool's instruction, subagent and hook files; and, through the skf-cloud setup script, Claude cloud sessions.
			{#if cloudLive}Those sessions can send usage back, and your coding agent reaches the cloud over MCP.{/if}
		</desc>
		<g class="d-flow">
			<path d="M200 150 H 250" />
			<path d="M370 150 C 400 150, 400 55, 430 55" />
			<path d="M370 150 H 430" />
			<path d="M370 150 C 400 150, 400 245, 430 245" />
			{#if cloudLive}
				<path d="M531 285 V 304 H 160 V 240" />
				<path d="M70 240 V 330" />
			{/if}
		</g>
		<rect class="d-box-accent" x="8" y="60" width="192" height="180" rx="12" />
		<text class="d-label d-strong" x="24" y="88">{cloudLive ? 'Skill Forge Cloud' : 'Registry (git)'}</text>
		{#each cloudLive ? cloud : registry as line, i (line)}
			<text class={['d-label', !cloudLive && 'd-mono']} x="24" y={116 + 22 * i}>{line}</text>
		{/each}
		{#if !cloudLive}<text class="d-label d-small d-muted" x="24" y="226">versions + SHA-256</text>{/if}

		<rect class="d-box" x="250" y="110" width="120" height="80" rx="10" />
		<text class="d-label d-strong" x="266" y="138">skf CLI</text>
		<text class="d-label d-mono d-muted" x="266" y="160">sync · validate</text>
		<text class="d-label d-mono d-muted" x="266" y="178">lock · install</text>

		<rect class="d-box" x="430" y="15" width="202" height="80" rx="10" />
		<text class="d-label d-strong" x="446" y="40">Your repo</text>
		<text class="d-label d-mono" x="446" y="62">skill-forge.json</text>
		<text class="d-label d-mono" x="446" y="82">.lock.json · .agents/skills</text>

		<rect class="d-box" x="430" y="110" width="202" height="80" rx="10" />
		<text class="d-label d-strong" x="446" y="135">Agent tool files</text>
		<text class="d-label d-mono" x="446" y="157">CLAUDE.md · AGENTS.md</text>
		<text class="d-label d-mono" x="446" y="177">subagents · hooks</text>

		<rect class="d-box" x="430" y="205" width="202" height="80" rx="10" />
		<text class="d-label d-strong" x="446" y="230">Claude cloud sessions</text>
		<text class="d-label d-mono" x="446" y="252">skf-cloud setup script</text>
		<text class="d-label d-mono" x="446" y="272">+ doctor</text>
		{#if cloudLive}
			<text class="d-label d-small" x="345" y="296" text-anchor="middle">usage, if you switch it on</text>
			<text class="d-label d-small" x="80" y="322">MCP, signed in as you</text>
			<rect class="d-box" x="8" y="330" width="192" height="76" rx="10" />
			<text class="d-label d-strong" x="24" y="355">Your coding agent</text>
			<text class="d-label d-small" x="24" y="376">Claude Code, Codex,</text>
			<text class="d-label d-small" x="24" y="393">Copilot CLI, Grok Build</text>
		{/if}
	</svg>
	<StackedDiagram
		rows={[
			...(cloudLive
				? [{ boxes: [{ name: 'Your coding agent', lines: ['connects over MCP, signed in as you'] }] }]
				: []),
			{
				boxes: [
					cloudLive
						? { name: 'Skill Forge Cloud', accent: true, lines: cloud }
						: { name: 'Registry (git)', accent: true, mono: true, lines: [...registry, 'versions + SHA-256'] }
				]
			},
			{ boxes: [{ name: 'skf CLI', mono: true, lines: ['sync · validate · lock · install'] }] },
			{
				head: 'Writes to',
				boxes: [
					{ name: 'Your repo', mono: true, lines: ['skill-forge.json', '.lock.json · .agents/skills'] },
					{ name: 'Agent tool files', mono: true, lines: ['CLAUDE.md · AGENTS.md', 'subagents · hooks'] },
					{ name: 'Claude cloud sessions', mono: true, lines: ['skf-cloud setup script', '+ doctor', ...(cloudLive ? ['sends usage, if you switch it on'] : [])] }
				]
			}
		]}
	/>
	<figcaption>What the CLI writes are copies: change the source, then sync again.</figcaption>
</figure>
