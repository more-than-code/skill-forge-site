<script lang="ts">
	// The forge loop: five stages on a circle around "your workflow", clockwise from the top.
	// A stage that is not live yet is drawn with a dashed outline and labelled "Coming".
	export type Stage = { name: string; live: boolean };
	let { stages }: { stages: Stage[] } = $props();

	const cx = 200;
	const cy = 200;
	const r = 138;
	const step = $derived(360 / stages.length);
	const at = (deg: number) => {
		const rad = (deg * Math.PI) / 180;
		return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
	};
	const nodes = $derived(stages.map((stage, i) => ({ ...stage, ...at(-90 + i * step) })));
	// One arrowhead halfway between each pair of stages, pointing clockwise along the circle.
	const arrows = $derived(
		stages.map((_, i) => {
			const deg = -90 + i * step + step / 2;
			return { ...at(deg), rotate: deg + 90 };
		})
	);
</script>

<figure class="figure loop">
	<svg viewBox="0 26 400 328" role="img" aria-labelledby="loop-title loop-desc">
		<title id="loop-title">The forge loop</title>
		<desc id="loop-desc">
			A cycle around your own workflow: {stages
				.map((stage) => `${stage.name} (${stage.live ? 'live' : 'coming'})`)
				.join(', then ')}, and back to the start.
		</desc>
		<g class="d-flow">
			<path d="M {cx} {cy - r} A {r} {r} 0 1 1 {cx - 0.01} {cy - r}" />
		</g>
		{#each arrows as arrow, i (i)}
			<path class="d-arrow" d="M -6 -5 L 4 0 L -6 5 Z" transform="translate({arrow.x} {arrow.y}) rotate({arrow.rotate})" />
		{/each}
		<circle class="d-box-accent" cx={cx} cy={cy} r="58" />
		<text class="d-label d-strong" x={cx} y={cy - 4} text-anchor="middle">Your workflow</text>
		<text class="d-label d-small" x={cx} y={cy + 16} text-anchor="middle">bring your own skills</text>
		{#each nodes as node (node.name)}
			<rect class={node.live ? 'd-box' : 'd-box d-coming'} x={node.x - 54} y={node.y - 24} width="108" height="48" rx="10" />
			<text class="d-label d-strong" x={node.x} y={node.y - 2} text-anchor="middle">{node.name}</text>
			<text class="d-label d-small" x={node.x} y={node.y + 15} text-anchor="middle">{node.live ? 'Live' : 'Coming'}</text>
		{/each}
	</svg>
	<figcaption>The forge loop. Dashed stages are not live yet.</figcaption>
</figure>

<style>
	.loop svg {
		max-width: 440px;
		margin: 0 auto;
	}

	.d-arrow {
		fill: var(--accent);
	}

	.d-coming {
		stroke-dasharray: 5 4;
	}
</style>
