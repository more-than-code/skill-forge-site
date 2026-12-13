<!-- The phone drawing of a wide diagram (phone-usability rule D4): the same boxes, stacked top to bottom in
     HTML, so text wraps at reading size instead of shrinking or running off the screen. A figure shows its
     SVG (class diagram-wide) above the 640 px boundary and this (class diagram-phone) below it; app.css
     switches them, and only one is ever displayed, so screen readers meet the content once. -->
<script module lang="ts">
	export type StackStep = { name: string; lines: string[]; place?: string | null; gate?: string | null; icon?: string | null };
	export type StackBox = { name: string; lines?: string[]; accent?: boolean; mono?: boolean; steps?: StackStep[]; icon?: string | null; tools?: string[] | null; foot?: string | null };
	export type StackRow = { head?: string; boxes: StackBox[] };
</script>

<script lang="ts">
	import ExplainerIcon from './ExplainerIcon.svelte';

	// flow: rows follow one another, so a dashed connector joins each row to the next.
	let { rows, flow = true }: { rows: StackRow[]; flow?: boolean } = $props();
</script>

<div class="diagram-phone stack" class:flow>
	{#each rows as row, i (i)}
		<div class="row">
			{#if row.head}<p class="head">{row.head}</p>{/if}
			<ul role="list">
				{#each row.boxes as box, j (j)}
					<li class="box" class:accent={box.accent}>
						<strong class:iconed={box.icon}>{#if box.icon}<ExplainerIcon id={box.icon} />{/if}{box.name}</strong>
						{#each box.lines ?? [] as line, k (k)}
							<span class="line" class:mono={box.mono}>{line}</span>
						{/each}
						{#if box.tools}<span class="line tools"><span class="eg">e.g.</span> {box.tools.join(', ')}</span>{/if}
						{#if box.foot}<span class="line">{box.foot}</span>{/if}
						{#if box.steps}
							<ol>
								{#each box.steps as step, k (k)}
									<li>
										{#if step.gate}<span class="gate iconed"><ExplainerIcon id="person" tone="alert" size={14} />{step.gate}</span>{/if}
										<strong>{k + 1}. {step.name}</strong>
										{#if step.place}<span class="place" class:iconed={step.icon}>{#if step.icon}<ExplainerIcon id={step.icon} size={14} />{/if}{step.place}</span>{/if}
										{#each step.lines as line, m (m)}<span class="line">{line}</span>{/each}
									</li>
								{/each}
							</ol>
						{/if}
					</li>
				{/each}
			</ul>
		</div>
	{/each}
</div>

<style>
	.stack {
		font-size: var(--fs-sm);
		line-height: var(--lh-snug);
	}

	.head {
		margin: 0 0 var(--space-2);
		color: var(--accent-ink);
		font-weight: var(--fw-bold);
	}

	ul {
		display: grid;
		gap: var(--space-2);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* A dashed connector from one row to the next, like the SVG's d-flow lines. */
	.flow .row + .row::before {
		content: '';
		display: block;
		width: 0;
		height: var(--space-5);
		margin: var(--space-1) auto;
		border-left: 2px dashed var(--accent);
	}

	.stack:not(.flow) .row + .row {
		margin-top: var(--space-4);
	}

	.box {
		display: grid;
		gap: var(--space-1);
		padding: var(--space-3);
		background: var(--surface-2);
		border: 1px solid var(--line-strong);
		border-radius: var(--r-md);
		overflow-wrap: anywhere;
	}

	.box.accent {
		background: var(--accent-wash);
		border-color: var(--accent);
	}

	.line {
		color: var(--ink-2);
	}

	.line.mono {
		color: var(--ink);
		font-family: var(--font-mono);
	}

	/* The number sits in the step's name, not as a list marker, so a gate above the name never takes it. */
	ol {
		display: grid;
		gap: var(--space-2);
		margin: var(--space-1) 0 0;
		padding-left: 0;
		list-style: none;
	}

	/* Steps keep their numbers: a list item, not a grid, with its parts stacked as blocks. */
	ol li > * {
		display: block;
		margin-top: var(--space-1);
	}

	ol li > :first-child {
		margin-top: 0;
	}

	/* A gate: a person decides before this step. */
	.gate {
		width: fit-content;
		padding: 0 var(--space-2);
		background: var(--critical-wash);
		border: 1px solid var(--critical);
		border-radius: var(--r-md);
		font-weight: var(--fw-bold);
	}

	.place {
		color: var(--accent-ink);
		font-weight: var(--fw-bold);
	}

	/* Example tools that fill a box's role. */
	.tools {
		font-weight: var(--fw-bold);
	}

	.eg {
		font-weight: var(--fw-regular);
	}

	/* An icon beside its label, never in place of it. */
	.iconed {
		display: flex;
		align-items: center;
		gap: var(--space-1);
	}
</style>
