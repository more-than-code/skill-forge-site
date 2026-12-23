<!-- Where you work, where Skill Forge Cloud runs and where the skills live: the simple picture for the home page,
     shown only once the console is live. The detailed one is ArchitectureDiagram, in the docs. Each link traces
     to skill-forge README (sync) and to skill-forge-cloud's MCP server, which acts as the signed-in person.
     Below 640 px the same boxes are stacked (StackedDiagram); keep the two in step. -->
<script lang="ts">
	import StackedDiagram from '$lib/StackedDiagram.svelte';

	const agent = { name: 'Your coding agent', lines: ['Claude Code, Codex,', 'Copilot CLI, Grok Build'] };
	const browser = { name: 'Your browser', lines: ['the console, for people'] };
	const cloud = { name: 'Skill Forge Cloud', lines: ['which skills your team uses', 'which set-up works better', 'your projects and their skills'] };
	const repos = { name: 'Your repositories', lines: ['your code, its skill list', 'and its copies of the skills'] };
	const registry = { name: 'Skill registry', lines: ['every skill and version,', 'in git'] };
	type Box = { name: string; lines: string[]; x: number; y: number; w: number; h: number; accent?: boolean };
	const boxes: Box[] = [
		{ ...agent, x: 8, y: 70, w: 210, h: 80 },
		{ ...browser, x: 8, y: 196, w: 210, h: 64 },
		{ ...cloud, x: 330, y: 114, w: 220, h: 102, accent: true },
		{ ...repos, x: 662, y: 70, w: 210, h: 80 },
		{ ...registry, x: 662, y: 196, w: 210, h: 80 }
	];
</script>

<figure class="figure wide">
	<svg class="explainer diagram-wide" viewBox="0 0 880 284" role="img" aria-labelledby="where-title" aria-describedby="where-desc">
		<title id="where-title">Where you work, where Skill Forge Cloud runs and where your skills live</title>
		<desc id="where-desc">
			You work in your coding agent or your browser. Both reach Skill Forge Cloud, a hosted service: the agent over
			MCP, acting as you, and the browser when you sign in. The skills live in git: a registry holds every version,
			sync puts copies in your repositories, and your agent reads them there.
		</desc>
		<text class="d-label d-head" x="8" y="16">Where you work</text>
		<text class="d-label d-head" x="330" y="76">Hosted service</text>
		<text class="d-label d-head" x="872" y="16" text-anchor="end">Where your skills live</text>
		<g class="d-flow">
			<path d="M767 70 V40 H113 V70" />
			<path d="M218 110 C 274 110, 274 145, 330 145" />
			<path d="M218 228 C 274 228, 274 190, 330 190" />
			<path d="M767 196 V150" />
		</g>
		<text class="d-label d-small" x="440" y="32" text-anchor="middle">the agent reads the project's skills</text>
		<text class="d-label d-small" x="276" y="108" text-anchor="middle">MCP, as you</text>
		<text class="d-label d-small" x="276" y="240" text-anchor="middle">sign in</text>
		<text class="d-label d-small" x="757" y="177" text-anchor="end">sync</text>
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
					{ ...browser, lines: ['the console, for people', 'you sign in with GitHub'] }
				]
			},
			{ head: 'Hosted service', boxes: [{ ...cloud, accent: true }] },
			{
				head: 'Where your skills live',
				boxes: [
					{ ...repos, lines: [repos.lines.join(' '), 'your agent reads them there'] },
					{ ...registry, lines: [registry.lines.join(' '), 'sync copies them to your repositories'] }
				]
			}
		]}
	/>
</figure>
