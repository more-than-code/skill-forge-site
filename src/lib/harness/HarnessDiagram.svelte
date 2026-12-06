<!-- The harness, end to end, in the skill-explainer diagram style (880 units wide, one accent).
     Every box traces to skill-forge bin/skf-cloud.mjs and docs/THREAD-REFRESH.md, docs/CLOUD-USAGE.md. -->
<script lang="ts">
	import StackedDiagram from '$lib/StackedDiagram.svelte';

	let { usageLive }: { usageLive: boolean } = $props();

	type Box = { x: number; y: number; name: string; lines: string[]; accent?: boolean };
	const W = 192;
	const ROW1 = 30;
	const ROW1_H = 124;
	const ROW2 = 200;
	const ROW2_H = 86;
	const LINE = 16;

	const boxes: Box[] = $derived([
		{ x: 8, y: ROW1, name: 'Registry main', lines: ['rules: core + cloud variant', 'skills and subagents', 'registry-lock.json hashes', 'its commit is the release'] },
		{ x: 230, y: ROW1, name: 'Environment build', lines: ['setup script runs', 'skf-cloud.mjs install', 'writes ~/.claude', 'state.json keeps the commit', 'cached in the snapshot'] },
		{ x: 452, y: ROW1, name: 'Thread-start hook', accent: true, lines: ["reads main's commit", 'same as state.json: stop', 'new: install --refresh', 'edited files are kept', 'done within 30 seconds'] },
		{ x: 674, y: ROW1, name: 'Agent session', lines: ['Claude Code loads ~/.claude', 'rules, skills, subagents', 'skills line in its context', 'tells you what needs you'] },
		{ x: 230, y: ROW2, name: 'Cloned repos', lines: ['skill-forge.json in each', 'declares skills and ranges'] },
		{ x: 452, y: ROW2, name: 'Doctor', lines: ['read-only, on demand', 'checks install, repos', 'and setup script'] },
		{ x: 674, y: ROW2, name: usageLive ? 'Usage push' : 'Usage push (Coming)', lines: ['after each turn', 'metadata only', 'to Skill Forge Cloud'] }
	]);
	const description = $derived(
		boxes.map((b) => `${b.name}: ${b.lines.join(', ')}`).join('. ') +
			'. The registry feeds the environment build, which the cloned repos also feed; the build hands its snapshot to the thread-start hook, which hands ~/.claude to the agent session. The agent runs doctor when asked, and a hook pushes usage after each turn.'
	);
	const mid = ROW1 + ROW1_H / 2;
	// Below 640 px the same boxes, one stage per row (StackedDiagram); order as in `boxes`.
	const [registry, build, hook, session, repos, doctor, usage] = $derived(boxes);
	const stacked = $derived([
		{ head: 'Source', boxes: [registry] },
		{ head: 'When the environment is built', boxes: [build, repos] },
		{ head: 'At every thread start', boxes: [hook] },
		{ head: 'In the thread', boxes: [session, { ...doctor, lines: [...doctor.lines, 'the agent runs it when asked'] }, usage] }
	]);
</script>

<figure class="figure wide">
	<svg class="explainer diagram-wide" viewBox="0 0 880 {ROW2 + ROW2_H + 8}" role="img" aria-labelledby="harness-title" aria-describedby="harness-desc">
		<title id="harness-title">How rules and skills reach a Claude cloud thread</title>
		<desc id="harness-desc">{description}</desc>
		<text class="d-label d-head" x="8" y="16">Source</text>
		<text class="d-label d-head" x="230" y="16">When the environment is built</text>
		<text class="d-label d-head" x="452" y="16">At every thread start</text>
		<text class="d-label d-head" x="674" y="16">In the thread</text>
		<g class="d-flow">
			<path d="M200 {mid} H230" />
			<path d="M422 {mid} H452" />
			<path d="M644 {mid} H674" />
			<path d="M326 {ROW2} V{ROW1 + ROW1_H}" />
			<path d="M716 {ROW1 + ROW1_H} V182 H548 V{ROW2}" />
			<path d="M800 {ROW1 + ROW1_H} V{ROW2}" />
		</g>
		<text class="d-label d-small" x="706" y="174" text-anchor="end">the agent runs it when asked</text>
		{#each boxes as b (b.x * 1000 + b.y)}
			<rect class={b.accent ? 'd-box-accent' : 'd-box'} x={b.x} y={b.y} width={W} height={b.y === ROW1 ? ROW1_H : ROW2_H} rx="8" />
			<text class="d-label d-strong" x={b.x + 12} y={b.y + 24}>{b.name}</text>
			{#each b.lines as line, j (j)}
				<text class="d-label d-small" x={b.x + 12} y={b.y + 44 + LINE * j}>{line}</text>
			{/each}
		{/each}
	</svg>
	<StackedDiagram rows={stacked} />
	<figcaption>
		One commit on the registry's main carries everything. The setup run installs it into the environment's snapshot;
		the hook moves each new thread to main's latest commit as it starts.
	</figcaption>
</figure>
