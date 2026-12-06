<script module lang="ts">
	export type Stage = { name: string; status: 'live' | 'partial' | 'coming'; hint: string };
</script>

<script lang="ts">
	// The forge loop as a ring: one segment per stage, clockwise from the top, around the tagline.
	// A stage that is not live yet gets a dashed outline and "Coming" in place of its number; a partly
	// live one keeps its solid outline on a plain fill, with "Partly live" in place of its number.
	let { stages }: { stages: Stage[] } = $props();

	const c = 200;
	const outer = 186;
	const inner = 104;
	const gap = 1.5; // degrees left empty on each side of a segment
	const span = $derived(360 / stages.length);
	const pt = (radius: number, deg: number) => {
		const rad = (deg * Math.PI) / 180;
		return `${(c + radius * Math.cos(rad)).toFixed(2)} ${(c + radius * Math.sin(rad)).toFixed(2)}`;
	};
	const segments = $derived(
		stages.map((stage, i) => {
			const mid = -90 + i * span;
			const a0 = mid - span / 2 + gap;
			const a1 = mid + span / 2 - gap;
			const d = `M ${pt(outer, a0)} A ${outer} ${outer} 0 0 1 ${pt(outer, a1)} L ${pt(inner, a1)} A ${inner} ${inner} 0 0 0 ${pt(inner, a0)} Z`;
			const rad = (mid * Math.PI) / 180;
			const r = 150; // label centre: a little outside the ring's middle, clear of the hub
			return { ...stage, n: String(i + 1).padStart(2, '0'), d, x: c + r * Math.cos(rad), y: c + r * Math.sin(rad) };
		})
	);
</script>

<figure class="figure loop">
	<svg viewBox="0 0 400 400" role="img" aria-labelledby="loop-title loop-desc">
		<title id="loop-title">The forge loop</title>
		<desc id="loop-desc">
			A ring of stages around your workflow: {stages
				.map((stage) => `${stage.name}, ${stage.hint} (${{ live: 'live', partial: 'partly live', coming: 'coming' }[stage.status]})`)
				.join('; then ')}; and back to the start.
		</desc>
		<g class="d-flow">
			<circle cx={c} cy={c} r="195" />
		</g>
		{#each segments as seg (seg.name)}
			<path class="seg {seg.status}" d={seg.d} />
			<text class="d-label d-mono num" x={seg.x} y={seg.y - 17} text-anchor="middle"
				>{{ live: seg.n, partial: 'Partly live', coming: 'Coming' }[seg.status]}</text
			>
			<text class="d-label d-strong name" x={seg.x} y={seg.y + 2} text-anchor="middle">{seg.name}</text>
			<text class="d-label d-small" x={seg.x} y={seg.y + 18} text-anchor="middle">{seg.hint}</text>
		{/each}
		<circle class="hub" cx={c} cy={c} r={inner - 8} />
		<image href="/favicon.svg" x={c - 15} y={c - 64} width="30" height="30" />
		<text class="d-label d-strong" x={c} y={c - 10} text-anchor="middle">Forged in real workflows.</text>
		<text class="d-label d-strong" x={c} y={c + 9} text-anchor="middle">Proven in real use.</text>
		<text class="d-label d-small hub-note" x={c} y={c + 34} text-anchor="middle">Bring your own skills.</text>
		<text class="d-label d-small hub-note" x={c} y={c + 49} text-anchor="middle">Your workflow at the centre.</text>
	</svg>
	<figcaption>
		The forge loop.{stages.some((stage) => stage.status === 'coming') ? ' The dashed stage is not live yet.' : ''}{stages.some(
			(stage) => stage.status === 'partial'
		)
			? ' The unfilled stage is partly live.'
			: ''}
	</figcaption>
</figure>

<style>
	.loop svg {
		max-width: 460px;
		margin: 0 auto;
	}

	.loop .d-flow circle {
		fill: none;
		stroke: var(--accent);
		stroke-width: 1.5;
		stroke-dasharray: 4 4;
	}

	.seg {
		fill: var(--accent-wash);
		stroke: var(--accent);
		stroke-width: 1.5;
	}

	.seg.partial {
		fill: var(--surface);
	}

	.seg.coming {
		fill: var(--surface);
		stroke: var(--line-strong);
		stroke-dasharray: 5 4;
	}

	.num {
		fill: var(--accent-ink);
		font-size: 10px;
	}

	.name {
		font-size: 16px;
	}

	/* Below the phone boundary the ring is drawn at about 0.85 scale (400 units in about 340 px): these
	   sizes keep every label at 12 px or more as drawn (phone-usability rule D5). */
	@media (max-width: 640px) {
		.loop {
			padding: var(--space-2);
		}

		.loop :global(.d-small) {
			font-size: 14px;
		}

		.num {
			font-family: var(--font-sans);
			font-size: 14px;
		}

		/* At a readable size the hub's two small lines no longer fit inside it; the eyebrow above the
		   headline already says "Bring your own skills". */
		.hub-note {
			display: none;
		}

		.name {
			font-size: 19px;
		}

		.loop :global(.d-strong:not(.name)) {
			font-size: 15px;
		}
	}

	.hub {
		fill: var(--surface);
		stroke: var(--line);
		stroke-width: 1;
	}
</style>
