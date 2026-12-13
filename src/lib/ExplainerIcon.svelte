<script module lang="ts">
	import Cloud from '@lucide/svelte/icons/cloud';
	import GitBranch from '@lucide/svelte/icons/git-branch';
	import Files from '@lucide/svelte/icons/files';
	import Laptop from '@lucide/svelte/icons/laptop';
	import ListChecks from '@lucide/svelte/icons/list-checks';
	import Lock from '@lucide/svelte/icons/lock';
	import User from '@lucide/svelte/icons/user';

	// The explainer icons (skill-forge docs/SHOWCASE.md), drawn from Lucide (ISC licence). Each means one
	// thing and always sits beside a text label: machine (the owner's computer), cloud (a cloud session or
	// workspace), person (a person decides), repo (a code repository or host), tracker (work items),
	// files (shared files), lock (secrets).
	const ICONS = { machine: Laptop, cloud: Cloud, person: User, repo: GitBranch, tracker: ListChecks, files: Files, lock: Lock };
	export const EXPLAINER_ICONS = Object.keys(ICONS);
</script>

<script lang="ts">
	// Decorative: the label beside it is text. x and y place it inside an SVG diagram; in HTML they are left out.
	let { id, size = 16, x, y, tone = 'accent' }: { id: string; size?: number; x?: number; y?: number; tone?: 'accent' | 'alert' } = $props();
	const Icon = $derived(ICONS[id as keyof typeof ICONS]);
</script>

{#if Icon}
	<Icon class="explainer-icon {tone}" {size} {x} {y} strokeWidth={1.75} aria-hidden="true" focusable="false" />
{/if}

<style>
	:global(.explainer-icon) {
		flex: none;
	}

	:global(.explainer-icon.accent) {
		color: var(--accent-ink);
	}

	:global(.explainer-icon.alert) {
		color: var(--critical);
	}
</style>
