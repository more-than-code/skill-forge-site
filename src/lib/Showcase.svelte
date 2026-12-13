<!-- A skill's showcase (skill-forge docs/SHOWCASE.md), in reading layers: value and highlights, the diagrams,
     use cases, workflow and runs, then the page's own children (install) and where it fits.
     Everything comes from the catalog snapshot, checked by scripts/catalog-lib.mjs. The diagram and the
     swatches are drawn here with the shared diagram classes, so they follow the tokens in light and dark. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { Showcase } from '$lib/catalog';
	import StackedDiagram from '$lib/StackedDiagram.svelte';
	import ExplainerIcon from '$lib/ExplainerIcon.svelte';

	// children: what the page shows between the detail and where it fits (how to install it).
	let { name, showcase, children }: { name: string; showcase: Showcase; children?: Snippet } = $props();

	// Diagram geometry, in SVG user units: boxes left to right, all as tall as the tallest.
	const BOX = 184;
	const GAP = 40;
	const PAD = 8;
	const stages = $derived(showcase.howItWorks?.stages ?? []);
	const boxHeight = $derived(40 + 16 * Math.max(...stages.map((stage) => stage.lines.length)));
	const width = $derived(PAD * 2 + stages.length * BOX + (stages.length - 1) * GAP);
	const height = $derived(boxHeight + PAD * 2);
	const x = (i: number) => PAD + i * (BOX + GAP);

	// Explainer diagrams (skill-forge docs/SHOWCASE.md), 880 units wide like the stage flow.
	type Box = { name: string; lines: string[] };
	const LINE = 15;
	// A read or output may carry one more line: the example tools that fill its role.
	const maxLines = (boxes: (Box & { tools?: string[] | null })[]) => Math.max(...boxes.map((b) => b.lines.length + (b.tools ? 1 : 0)));

	const model = $derived(showcase.model);
	const modelHeight = $derived(model ? 34 + model.layers.length * 56 - 2 : 0);
	// Column heads: the showcase names them when its model is not a stack of layers (a mapping, say).
	const heads = $derived(model?.heads ?? { name: 'Layer, top to bottom', owner: 'Who changes it' });
	const ownerPrefix = $derived(model?.heads ? model.heads.owner : 'Changed by');

	// Operation: reads | the skill and its steps | outputs. Side boxes spread over the centre's height.
	const operation = $derived(showcase.operation);
	const TOP = 30;
	// A step: an optional gate (a person decides before it), its name, an optional place, its lines.
	type Step = Box & { where: string | null; gate: string | null };
	const GATE = 28;
	const stepHeight = (b: Step) => (b.gate ? GATE : 0) + 18 + LINE * (b.lines.length + (b.where ? 1 : 0)) + 10;
	const opHeight = $derived.by(() => {
		if (!operation) return 0;
		const side = (boxes: Box[]) => boxes.length * (40 + LINE * maxLines(boxes)) + (boxes.length - 1) * 12;
		const centre = 46 + operation.steps.reduce((sum, b) => sum + stepHeight(b), 0);
		return Math.max(side(operation.reads), side(operation.outputs), centre);
	});
	function column<T extends Box>(boxes: T[], height: number) {
		const h = 40 + LINE * maxLines(boxes);
		const gap = boxes.length > 1 ? (height - boxes.length * h) / (boxes.length - 1) : 0;
		return boxes.map((b, i) => ({ ...b, h, y: boxes.length > 1 ? TOP + i * (h + gap) : TOP + (height - h) / 2 }));
	}
	const reads = $derived(operation ? column(operation.reads, opHeight) : []);
	const outputs = $derived(operation ? column(operation.outputs, opHeight) : []);
	const steps = $derived.by(() => {
		if (!operation) return [];
		let y = TOP + 46;
		return operation.steps.map((b, i) => {
			const at = y;
			y += stepHeight(b);
			const top = at + (b.gate ? GATE : 0) + 14;
			return { ...b, n: i + 1, y: at, top, sub: top + 16 };
		});
	});
	// Connectors meet the step a box names, or the skill's name row when it names none.
	const meet = (step: number | null) => (step ? steps[step - 1].top - 5 : TOP + 19);
	const readPath = (b: { y: number; h: number; step: number | null }) => `M248 ${b.y + b.h / 2} H279 V${meet(b.step)} H310`;
	const outputPath = (b: { y: number; h: number; step: number | null }) => `M570 ${meet(b.step)} H601 V${b.y + b.h / 2} H632`;
	const stepText = (b: Step, i: number) =>
		`${b.gate ? `${b.gate}, then ` : ''}${i + 1}. ${b.name}${b.where ? ` (${b.where})` : ''}${b.lines.length ? `, ${b.lines.join(' ')}` : ''}`;
	const sideText = (b: Box & { step: number | null; tools: string[] | null }) =>
		`${said(b)}${b.tools ? ` (for example ${b.tools.join(', ')})` : ''}${b.step ? ` (step ${b.step})` : ''}`;

	// Fit: the skill in the middle, up to four parts at the corners.
	const fit = $derived(showcase.fit);
	const fitRows = $derived(fit && fit.parts.length > 2 ? 2 : 1);
	const SLOTS = [
		{ x: 8, y: 8 },
		{ x: 622, y: 8 },
		{ x: 8, y: 120 },
		{ x: 622, y: 120 }
	];
	const LINKS_TWO_ROWS = ['M258 48 H340 V80', 'M622 48 H540 V80', 'M258 160 H340 V128', 'M622 160 H540 V128'];
	const LINKS_ONE_ROW = ['M258 48 H330', 'M622 48 H550'];
	// Where each connector's relation label sits, above its horizontal run.
	const LABELS_TWO_ROWS = [{ x: 299, y: 42 }, { x: 581, y: 42 }, { x: 299, y: 154 }, { x: 581, y: 154 }];
	const LABELS_ONE_ROW = [{ x: 294, y: 42 }, { x: 586, y: 42 }];
	const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
	const fitSkills = $derived(fit ? fit.parts.filter((p) => p.skill) : []);
	const said = (b: Box) => `${b.name}: ${b.lines.join(' ')}`;
	const owner = (l: { owner: string; ownerNote: string | null }) => `${ownerPrefix}: ${l.owner}${l.ownerNote ? `, ${l.ownerNote}` : ''}`;

</script>

<section class="showcase" aria-labelledby="value-title">
	<header class="section-head">
		<p class="eyebrow">Why it matters</p>
		<h2 id="value-title">What it gives a team</h2>
	</header>
	<p class="lead">{showcase.value}</p>
	{#if showcase.highlights}
		<ul class="highlights">
			{#each showcase.highlights as item, i (i)}
				<li>
					<strong>{item.title}</strong>
					<span>{item.line}</span>
				</li>
			{/each}
		</ul>
	{/if}
</section>

{#if model}
	<section class="showcase" aria-labelledby="model-title">
		<header class="section-head">
			<p class="eyebrow">The model</p>
			<h2 id="model-title">{model.title}</h2>
		</header>
		<figure class="figure wide">
			<svg class="explainer diagram-wide" viewBox="0 0 880 {modelHeight}" role="img" aria-labelledby="model-svg-title" aria-describedby="model-svg-desc">
				<title id="model-svg-title">{model.title}</title>
				<desc id="model-svg-desc">{model.layers.map((l) => `${l.name}: ${l.holds}. ${owner(l)}`).join('. ')}.</desc>
				<text class="d-label d-head" x="8" y="16">{heads.name}</text>
				<text class="d-label d-head" x="560" y="16">{heads.owner}</text>
				{#each model.layers as layer, i (i)}
					<rect class={layer.accent ? 'd-box-accent' : 'd-box'} x="8" y={34 + i * 56} width="532" height="46" rx="8" />
					<text class="d-label d-strong" x="20" y={34 + i * 56 + 20}>{layer.name}</text>
					<text class="d-label d-small" x="20" y={34 + i * 56 + 36}>{layer.holds}</text>
					<text class="d-label" x="560" y={34 + i * 56 + 20}>{layer.owner}</text>
					{#if layer.ownerNote}
						<text class="d-label d-small" x="560" y={34 + i * 56 + 36}>{layer.ownerNote}</text>
					{/if}
				{/each}
			</svg>
			<StackedDiagram
				flow={false}
				rows={[{ head: heads.name, boxes: model.layers.map((l) => ({ name: l.name, lines: [l.holds, owner(l)], accent: l.accent })) }]}
			/>
			{#if model.caption}<figcaption>{model.caption}</figcaption>{/if}
		</figure>
	</section>
{/if}

{#if operation}
	<section class="showcase" aria-labelledby="how-title">
		<header class="section-head">
			<p class="eyebrow">How it works</p>
			<h2 id="how-title">{operation.title}</h2>
		</header>
		<figure class="figure wide">
			<svg class="explainer diagram-wide" viewBox="0 0 880 {TOP + opHeight + 8}" role="img" aria-labelledby="how-svg-title" aria-describedby="how-svg-desc">
				<title id="how-svg-title">{operation.title}</title>
				<desc id="how-svg-desc">It reads: {operation.reads.map(sideText).join('; ')}. Its steps: {operation.steps.map(stepText).join('; ')}. It hands back: {operation.outputs.map(sideText).join('; ')}.</desc>
				<text class="d-label d-head" x="8" y="16">Reads</text>
				<text class="d-label d-head" x="310" y="16">The skill</text>
				<text class="d-label d-head" x="632" y="16">Hands back</text>
				<g class="d-flow">
					{#each reads as b, i (i)}<path d={readPath(b)} />{/each}
					{#each outputs as b, i (i)}<path d={outputPath(b)} />{/each}
				</g>
				{#each reads as b, i (i)}
					<rect class="d-box" x="8" y={b.y} width="240" height={b.h} rx="8" />
					{#if b.icon}<ExplainerIcon id={b.icon} size={15} x={20} y={b.y + 10} />{/if}
					<text class="d-label d-strong" x={b.icon ? 41 : 20} y={b.y + 22}>{b.name}</text>
					{#each b.lines as line, j (j)}<text class="d-label d-small" x="20" y={b.y + 40 + LINE * j}>{line}</text>{/each}
					{#if b.tools}<text class="d-label d-small d-tools" x="20" y={b.y + 40 + LINE * b.lines.length}><tspan class="d-eg">e.g.</tspan> {b.tools.join(', ')}</text>{/if}
				{/each}
				<rect class="d-box-accent" x="310" y={TOP} width="260" height={opHeight} rx="8" />
				<text class="d-label d-strong" x="326" y={TOP + 24}>{name}</text>
				{#each steps as b (b.n)}
					{#if b.gate}
						<rect class="d-box-alert" x="322" y={b.y - 2} width="236" height="22" rx="11" />
						<ExplainerIcon id="person" tone="alert" size={13} x={333} y={b.y + 2.5} />
						<text class="d-label d-gate" x="351" y={b.y + 13}>{b.gate}</text>
					{/if}
					<text class="d-label d-strong" x="326" y={b.top}>{b.n}  {b.name}</text>
					{#if b.icon}<ExplainerIcon id={b.icon} size={13} x={342} y={b.sub - 10.5} />{/if}
					{#if b.where}<text class="d-label d-small d-place" x={b.icon ? 360 : 342} y={b.sub}>{b.where}</text>{/if}
					{#each b.lines as line, j (j)}<text class="d-label d-small" x="342" y={b.sub + LINE * (j + (b.where ? 1 : 0))}>{line}</text>{/each}
				{/each}
				{#each outputs as b, i (i)}
					<rect class="d-box" x="632" y={b.y} width="240" height={b.h} rx="8" />
					{#if b.icon}<ExplainerIcon id={b.icon} size={15} x={644} y={b.y + 10} />{/if}
					<text class="d-label d-strong" x={b.icon ? 665 : 644} y={b.y + 22}>{b.name}</text>
					{#each b.lines as line, j (j)}<text class="d-label d-small" x="644" y={b.y + 40 + LINE * j}>{line}</text>{/each}
					{#if b.tools}<text class="d-label d-small d-tools" x="644" y={b.y + 40 + LINE * b.lines.length}><tspan class="d-eg">e.g.</tspan> {b.tools.join(', ')}</text>{/if}
				{/each}
			</svg>
			<StackedDiagram
				rows={[
					{ head: 'Reads', boxes: operation.reads.map((b) => ({ ...b, foot: b.step ? `Read in step ${b.step}` : null })) },
					{ head: 'The skill', boxes: [{ name, accent: true, steps: operation.steps.map((b) => ({ name: b.name, lines: b.lines, place: b.where, gate: b.gate, icon: b.icon })) }] },
					{ head: 'Hands back', boxes: operation.outputs.map((b) => ({ ...b, foot: b.step ? `From step ${b.step}` : null })) }
				]}
			/>
			{#if operation.caption}<figcaption>{operation.caption}</figcaption>{/if}
		</figure>
	</section>
{:else if showcase.howItWorks}
<section class="showcase" aria-labelledby="how-title">
	<header class="section-head">
		<p class="eyebrow">How it works</p>
		<h2 id="how-title">{showcase.howItWorks.title}</h2>
	</header>
	<figure class="figure wide">
		<svg class="flow diagram-wide" viewBox="0 0 {width} {height}" role="img" aria-labelledby="how-svg-title" aria-describedby="how-svg-desc">
			<title id="how-svg-title">{showcase.howItWorks.title}</title>
			<desc id="how-svg-desc">{stages.map((stage) => `${stage.name}: ${stage.lines.join(' ')}`).join('. Then ')}.</desc>
			<g class="d-flow">
				{#each stages.slice(1) as _, i (i)}
					<path d="M{x(i) + BOX} {PAD + boxHeight / 2} H{x(i + 1)}" />
				{/each}
			</g>
			{#each stages as stage, i (i)}
				<rect class={stage.accent ? 'd-box-accent' : 'd-box'} x={x(i)} y={PAD} width={BOX} height={boxHeight} rx="8" />
				<text class="d-label d-strong" x={x(i) + 12} y={PAD + 24}>{stage.name}</text>
				{#each stage.lines as line, j (j)}
					<text class="d-label d-small" x={x(i) + 12} y={PAD + 44 + 16 * j}>{line}</text>
				{/each}
			{/each}
		</svg>
		<StackedDiagram rows={stages.map((stage) => ({ boxes: [stage] }))} />
	</figure>
</section>
{/if}

{#if showcase.useCases}
	<section class="showcase" aria-labelledby="uses-title">
		<header class="section-head">
			<p class="eyebrow">Use cases</p>
			<h2 id="uses-title">When to reach for it</h2>
		</header>
		<ul class="cases">
			{#each showcase.useCases as use, i (i)}
				<li>
					<p class="ask"><span class="muted">You ask:</span> {use.ask}</p>
					<p class="get"><strong>You get:</strong> {use.get}</p>
				</li>
			{/each}
		</ul>
	</section>
{/if}

<!-- The steps diagram already lists the steps, so the workflow list shows only without one. -->
{#if !operation}
<section class="showcase" aria-labelledby="workflow-title">
	<header class="section-head">
		<p class="eyebrow">Workflow</p>
		<h2 id="workflow-title">What the agent does</h2>
	</header>
	<ol class="steps">
		{#each showcase.workflow as step, i (i)}
			<li>{step}</li>
		{/each}
	</ol>
</section>
{/if}

{#if showcase.inAction.length > 0}
<section class="showcase" aria-labelledby="action-title">
	<header class="section-head">
		<p class="eyebrow">See it in action</p>
		<h2 id="action-title">Run on our own products</h2>
	</header>
	<div class="samples">
		{#each showcase.inAction as item, i (i)}
			<figure class="figure sample">
				{#if item.kind === 'image'}
					<img src="/showcase/{name}/{item.file}" alt={item.alt} loading="lazy" />
				{:else if item.kind === 'excerpt'}
					<pre><code>{item.excerpt}</code></pre>
				{:else if item.kind === 'swatches'}
					<ul class="swatches">
						{#each item.swatches as swatch, k (k)}
							<li>
								<svg class="chip-colour" viewBox="0 0 40 40" aria-hidden="true">
									<rect class="swatch" x="0.5" y="0.5" width="39" height="39" rx="6" fill={swatch.hex} />
								</svg>
								<span class="swatch-name">{swatch.name}</span>
								<code>{swatch.hex}</code>
							</li>
						{/each}
					</ul>
				{/if}
				<figcaption>
					{item.caption}
					<span class="source">Source: {item.source}</span>
				</figcaption>
			</figure>
		{/each}
	</div>
</section>
{/if}

{@render children?.()}

{#if fit}
	<section class="showcase" aria-labelledby="fit-title">
		<header class="section-head">
			<p class="eyebrow">Where it fits</p>
			<h2 id="fit-title">{fit.title}</h2>
		</header>
		<figure class="figure wide">
			<svg class="explainer diagram-wide" viewBox="0 0 880 {fitRows === 2 ? 208 : 96}" role="img" aria-labelledby="fit-svg-title" aria-describedby="fit-svg-desc">
				<title id="fit-svg-title">{fit.title}</title>
				<desc id="fit-svg-desc">{name} works with: {fit.parts.map((p) => `${p.relation ? `${p.relation} ` : ''}${said(p)}`).join('; ')}.</desc>
				<g class="d-flow">
					{#each fit.parts as _, i (i)}<path d={(fitRows === 2 ? LINKS_TWO_ROWS : LINKS_ONE_ROW)[i]} />{/each}
				</g>
				{#each fit.parts as part, i (i)}
					{#if part.relation}
						{@const at = (fitRows === 2 ? LABELS_TWO_ROWS : LABELS_ONE_ROW)[i]}
						<text class="d-label d-small d-relation" x={at.x} y={at.y} text-anchor="middle">{part.relation}</text>
					{/if}
				{/each}
				<rect class="d-box-accent" x={fitRows === 2 ? 340 : 330} y={fitRows === 2 ? 80 : 24} width={fitRows === 2 ? 200 : 220} height="48" rx="8" />
				<text class="d-label d-strong" x="440" y={fitRows === 2 ? 109 : 53} text-anchor="middle">{name}</text>
				{#each fit.parts as part, i (i)}
					<rect class="d-box" x={SLOTS[i].x} y={SLOTS[i].y} width="250" height="80" rx="8" />
					<text class="d-label d-strong" x={SLOTS[i].x + 12} y={SLOTS[i].y + 24}>{part.name}</text>
					{#each part.lines as line, j (j)}<text class="d-label d-small" x={SLOTS[i].x + 12} y={SLOTS[i].y + 44 + LINE * j}>{line}</text>{/each}
				{/each}
			</svg>
			<StackedDiagram
				flow={false}
				rows={[
					{ boxes: [{ name, accent: true }] },
					{ head: 'Works with', boxes: fit.parts.map((p) => ({ ...p, lines: p.relation ? [capital(p.relation), ...p.lines] : p.lines })) }
				]}
			/>
			{#if fit.caption || fitSkills.length > 0}
				<figcaption>
					{#if fit.caption}{fit.caption}{/if}
					{#if fitSkills.length > 0}
						<span class="related">Skills here: {#each fitSkills as part, i (part.name)}{i > 0 ? ', ' : ''}<a href="/skills/{part.name}">{part.name}</a>{/each}</span>
					{/if}
				</figcaption>
			{/if}
		</figure>
	</section>
{/if}

<style>
	.showcase {
		margin: var(--space-7) 0;
	}

	.highlights {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr));
		gap: var(--space-4);
		margin: var(--space-5) 0 0;
		padding: 0;
		list-style: none;
	}

	.highlights li {
		display: flex;
		flex-direction: column;
		gap: var(--space-1);
		min-width: 0;
	}

	.highlights strong {
		font-size: var(--fs-md);
	}

	.highlights span {
		color: var(--ink-2);
	}

	.lead {
		max-width: 48rem;
		font-size: var(--fs-lg);
		margin: 0;
	}

	.steps {
		max-width: 48rem;
		margin: 0;
		padding-left: var(--space-5);
	}

	.steps li {
		margin-bottom: var(--space-2);
	}

	.samples {
		display: grid;
		gap: var(--space-5);
	}

	/* Grid items may shrink below their content, so a long excerpt scrolls inside its frame. */
	.sample {
		min-width: 0;
	}

	.sample img {
		display: block;
		width: 100%;
		height: auto;
		border-radius: var(--r-md);
	}

	/* Excerpts are short report lines: wrap them rather than scroll. */
	.sample pre {
		margin: 0;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}

	/* At most 4 stages (872 units), so text stays near its size; on phones the flow scrolls inside figure.wide. */
	.figure.wide .flow {
		min-width: 720px;
	}

	/* Explainer diagrams are 880 units wide; on phones they scroll inside figure.wide. */
	.figure.wide .explainer {
		min-width: 720px;
	}

	/* Example tools that fill a box's role: told apart from the box's own lines. */
	.d-tools {
		font-weight: var(--fw-bold);
	}

	.d-eg {
		font-weight: var(--fw-regular);
	}

	/* A gate: a person decides before the step below it. */
	.d-gate {
		font-size: 11px; /* SVG user units */
		font-weight: var(--fw-bold);
	}

	/* Where a step runs, and what a fit part is to the skill. */
	.d-place,
	.d-relation {
		fill: var(--accent-ink);
		font-weight: var(--fw-bold);
	}

	/* The label masks the dashed line under it. */
	.d-relation {
		paint-order: stroke;
		stroke: var(--surface);
		stroke-width: 4px;
	}

	.related {
		display: block;
		margin-top: var(--space-1);
	}

	.cases {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
		gap: var(--space-4);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.cases li {
		min-width: 0;
		padding: var(--space-4);
		background: var(--surface);
		box-shadow: var(--edge);
		border-radius: var(--r-lg);
	}

	.ask {
		margin: 0 0 var(--space-2);
		font-weight: var(--fw-bold);
	}

	.ask .muted {
		font-weight: var(--fw-regular);
	}

	.get {
		margin: 0;
		color: var(--ink-2);
		font-size: var(--fs-sm);
	}

	.get strong {
		color: var(--ink);
	}

	/* The swatch keeps the brand colour as data; its edge makes light swatches visible on the surface. */
	.swatch {
		stroke: var(--line-strong);
		stroke-width: 1;
	}

	.swatches {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(5rem, 1fr));
		gap: var(--space-3);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.swatches li {
		display: grid;
		gap: var(--space-1);
		font-size: var(--fs-sm);
	}

	.chip-colour {
		display: block;
		width: 100%;
		height: auto;
		max-width: 4rem;
	}

	.swatches code {
		color: var(--ink-2);
		font-size: var(--fs-xs);
	}

	.source {
		display: block;
		margin-top: var(--space-1);
		font-size: var(--fs-xs);
	}
</style>
