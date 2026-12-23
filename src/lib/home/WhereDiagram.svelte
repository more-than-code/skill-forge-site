<!-- Where you work, where Skill Forge Cloud runs and where the skills are used: the simple picture for the home
     page, shown only once the console is live. The detailed one, with the registry, is ArchitectureDiagram in the
     docs. Each link traces to skill-forge (skf sync and the thread installer pick skills from the cloud's catalog,
     docs/DESIGN.md and docs/CLOUD-THREADS.md) and to skill-forge-cloud (docs/CATALOG.md; its MCP server acts as
     the signed-in person). Below 640 px the same boxes are stacked (StackedDiagram); keep the two in step. -->
<script lang="ts">
	import StackedDiagram from '$lib/StackedDiagram.svelte';

	const agent = { name: 'Your coding agent', lines: ['Claude Code, Codex,', 'Copilot CLI, Grok Build'] };
	const browser = { name: 'Your browser', lines: ['the console, for people'] };
	const cloud = {
		name: 'Skill Forge Cloud',
		lines: ['the skill catalog: public skills', 'and your own private ones', 'which skills your team uses', 'which set-up works better']
	};
	const repos = { name: 'Your repositories', lines: ['your code, and the list', 'of skills it needs'] };
	type Box = { name: string; lines: string[]; x: number; y: number; w: number; h: number; accent?: boolean };
	const boxes: Box[] = [
		{ ...agent, x: 8, y: 70, w: 210, h: 80 },
		{ ...browser, x: 8, y: 180, w: 210, h: 64 },
		{ ...cloud, x: 325, y: 90, w: 230, h: 124, accent: true },
		{ ...repos, x: 662, y: 112, w: 210, h: 80 }
	];
</script>

<figure class="figure wide">
	<svg class="explainer diagram-wide" viewBox="0 0 880 256" role="img" aria-labelledby="where-title" aria-describedby="where-desc">
		<title id="where-title">Where you work, where Skill Forge Cloud runs and where the skills are used</title>
		<desc id="where-desc">
			You work in your coding agent or your browser. Both reach Skill Forge Cloud, a hosted service with the skill
			catalog: the agent over MCP, acting as you, and the browser when you sign in. Each of your repositories lists
			the skills it needs from the catalog, and your agent uses them there.
		</desc>
		<text class="d-label d-head" x="8" y="16">Where you work</text>
		<text class="d-label d-head" x="325" y="76">Hosted service</text>
		<text class="d-label d-head" x="872" y="16" text-anchor="end">Where the skills are used</text>
		<g class="d-flow">
			<path d="M767 112 V40 H113 V70" />
			<path d="M218 110 C 272 110, 272 132, 325 132" />
			<path d="M218 212 C 272 212, 272 180, 325 180" />
			<path d="M555 152 H662" />
		</g>
		<text class="d-label d-small" x="440" y="32" text-anchor="middle">the agent works in your code, with its skills</text>
		<text class="d-label d-small" x="272" y="106" text-anchor="middle">MCP, as you</text>
		<text class="d-label d-small" x="272" y="226" text-anchor="middle">sign in</text>
		<text class="d-label d-small" x="608" y="142" text-anchor="middle">skills you pick</text>
		{#each boxes as b (b.name)}
			<rect class={b.accent ? 'd-box-accent' : 'd-box'} x={b.x} y={b.y} width={b.w} height={b.h} rx="10" />
			<text class="d-label d-strong" x={b.x + 16} y={b.y + 27}>{b.name}</text>
			{#each b.lines as line, i (i)}<text class="d-label" x={b.x + 16} y={b.y + 48 + 18 * i}>{line}</text>{/each}
		{/each}
	</svg>
	<StackedDiagram
		flow={false}
		rows={[
			{
				head: 'Where you work',
				boxes: [
					{ ...agent, lines: [agent.lines.join(' '), 'connects to the cloud over MCP, as you'] },
					{ ...browser, lines: [...browser.lines, 'you sign in with GitHub'] }
				]
			},
			{
				head: 'Hosted service',
				boxes: [{ ...cloud, lines: [cloud.lines.slice(0, 2).join(' '), ...cloud.lines.slice(2)], accent: true }]
			},
			{
				head: 'Where the skills are used',
				boxes: [{ ...repos, lines: [repos.lines.join(' '), 'your agent works here, with the skills you pick'] }]
			}
		]}
	/>
</figure>
