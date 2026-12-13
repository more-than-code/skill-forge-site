<script lang="ts">
	import '$lib/tokens/tokens.css';
	import '../app.css';
	import { COUNT_SCRIPT, COUNT_URL, FAMILY, REPO_URL, SIGN_IN_URL, SITE_REPO_URL } from '$lib/links';
	import { formatDate, snapshotDate } from '$lib/catalog';

	let { data, children } = $props();

	const NAV = [
		{ href: '/skills', label: 'Skills' },
		{ href: '/harness', label: 'Harness' },
		{ href: '/#agents', label: 'Agent setup' },
		{ href: '/search', label: 'Search' }
	];
</script>

<!-- GitHub's mark: Octicons mark-github, MIT licence, Copyright (c) GitHub Inc. -->
{#snippet githubMark()}
	<svg viewBox="0 0 16 16" width="24" height="24" aria-hidden="true" focusable="false">
		<path
			fill="currentColor"
			d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"
		/>
	</svg>
{/snippet}

<!-- Visit counting: GoatCounter's count.js, the one third-party script (README, "How it is built"). -->
<svelte:head>
	<script data-goatcounter={COUNT_URL} async src={COUNT_SCRIPT}></script>
</svelte:head>

<!-- One header row at every width. Below 640 px the four page links and GitHub move behind "Menu", a <details>
     disclosure (the Site runs no script of its own here), and the row stays at the top of the screen as you scroll. -->
<header>
	<nav class="wrap" aria-label="Main">
		<!-- Below 360 px and from 641 to 699 px the name shortens to "SKF Cloud" (see .short below);
		     the link's accessible name is the full name at every width. -->
		<a class="brand" href="/" aria-label="Skill Forge Cloud">
			<img src="/favicon.svg" alt="" width="28" height="28" />
			<span class="full">Skill Forge Cloud</span>
			<span class="short">SKF Cloud</span>
		</a>
		<div class="links">
			{#each NAV as link (link.href)}
				<a class="wide-only" href={link.href}>{link.label}</a>
			{/each}
			<!-- The source link is GitHub's mark with the word GitHub (landing-page doctrine 8): in the row on wide
			     screens (the mark alone from 641 to 739 px, see .word below), and as the menu's last row on phones. -->
			<a class="github wide-only" href={REPO_URL} aria-label="Skill Forge on GitHub">{@render githubMark()} <span class="word">GitHub</span></a>
			{#if data.consoleLive}
				<a class="button primary" href={SIGN_IN_URL}>Sign in</a>
			{/if}
			<details class="menu">
				<summary>Menu</summary>
				<ul role="list">
					{#each NAV as link (link.href)}
						<li><a href={link.href}>{link.label}</a></li>
					{/each}
					<li><a class="github" href={REPO_URL} aria-label="Skill Forge on GitHub">{@render githubMark()} GitHub</a></li>
				</ul>
			</details>
		</div>
	</nav>
</header>

<main class="wrap">
	{@render children()}
</main>

<footer>
	<div class="wrap muted">
		<p>
			Skill Forge's registry and <code>skf</code> CLI are open source under the Apache 2.0 licence:
			<a href={REPO_URL}>more-than-code/skill-forge</a>.
			For AI agents: <a href="/llms.txt">llms.txt</a>. <a href={SITE_REPO_URL}>Site source</a>.
		</p>
		<p class="dates">
			{#if data.siteUpdated}Site last changed <time datetime={data.siteUpdated}>{formatDate(data.siteUpdated)}</time>{' · '}{/if}Skill catalog as of {snapshotDate()}
		</p>
		<section class="family" aria-labelledby="family">
			<h2 id="family">More from the family</h2>
			<ul role="list">
				{#each FAMILY as product (product.name)}
					<li><a href={product.url}>{product.name}</a>: {product.line}</li>
				{/each}
			</ul>
		</section>
	</div>
</footer>

<style>
	header {
		border-bottom: 1px solid var(--line);
		background: var(--surface);
	}

	nav {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-3);
		min-height: 64px; /* off-scale: header height */
		flex-wrap: wrap;
	}

	.brand {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
		min-height: 44px;
		color: var(--ink);
		font-weight: var(--fw-bold);
		font-size: var(--fs-lg);
		text-decoration: none;
	}

	.brand .short {
		display: none;
	}

	/* Below 360 px, and just above the phone boundary where the brand shares the row with every link
	   (641-699 px), the name shortens to "SKF Cloud" so the header stays one row. */
	@media (max-width: 359px), (min-width: 641px) and (max-width: 699px) {
		.brand .full {
			display: none;
		}

		.brand .short {
			display: inline;
		}
	}

	/* The mark's tile is a fixed dark slate; a hairline keeps its edge visible on the dark header. */
	.brand img {
		border-radius: var(--r-sm);
		box-shadow: 0 0 0 1px var(--line-2);
	}

	.links {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		/* Just above the phone boundary the five links and Sign in need tighter gaps to stay on one row;
		   from about 660 px on, the gap is the full space-4. */
		gap: 0 clamp(var(--space-3), calc(100vw - 645px), var(--space-4)); /* off-scale: 645px tracks the 640 px boundary */
	}

	.links > a {
		white-space: nowrap;
	}

	.links > a:not(.button) {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		color: var(--ink);
		text-decoration: none;
	}

	.links > a:not(.button):hover {
		color: var(--accent-ink);
	}

	.links > a.github {
		justify-content: center;
		gap: var(--space-2);
		min-width: 44px; /* the tap target when the word hides and the mark stands alone */
	}

	/* Just above the phone boundary the row has no room for the word: from 641 to 739 px the link is the
	   mark alone (its accessible name stays "Skill Forge on GitHub"); the word shows from 740 px. */
	@media (min-width: 641px) and (max-width: 739px) {
		.links > a.github .word {
			display: none;
		}
	}

	.links > a.github:focus-visible {
		outline: var(--focus-width) solid var(--focus);
		outline-offset: var(--focus-offset);
	}

	.menu {
		display: none;
	}

	/* The phone boundary (640 px, as in app.css): one sticky row with Sign in and Menu. */
	@media (max-width: 640px) {
		header {
			position: sticky;
			top: 0;
			z-index: 1;
		}

		nav {
			flex-wrap: nowrap;
			gap: var(--space-2);
		}

		/* On the narrowest phones the name wraps onto two lines rather than run under Sign in. */
		.brand {
			min-width: 0;
			line-height: var(--lh-tight);
		}

		.links {
			flex-wrap: nowrap;
			gap: var(--space-2);
		}

		.links > a.wide-only {
			display: none;
		}

		.links > .button {
			padding: 0 var(--space-4);
		}

		.menu {
			display: block;
		}

		.menu summary {
			display: inline-flex;
			align-items: center;
			min-height: 44px;
			min-width: 44px;
			padding: 0 var(--space-3);
			border: 1px solid var(--line-strong);
			border-radius: var(--r-md);
			color: var(--ink);
			font-weight: var(--fw-bold);
			cursor: pointer;
			list-style: none;
		}

		.menu summary::-webkit-details-marker {
			display: none;
		}

		.menu summary::after {
			content: '';
			width: 0.45em;
			height: 0.45em;
			margin-left: var(--space-2);
			border-right: 2px solid currentColor;
			border-bottom: 2px solid currentColor;
			transform: translateY(-25%) rotate(45deg);
		}

		.menu[open] summary {
			background: var(--surface-2);
		}

		.menu[open] summary::after {
			transform: translateY(25%) rotate(-135deg);
		}

		.menu summary:focus-visible {
			outline: var(--focus-width) solid var(--focus);
			outline-offset: var(--focus-offset);
		}

		/* The open menu drops down under the row, full width, one 48 px row per page. */
		.menu ul {
			position: absolute;
			top: 100%;
			left: 0;
			right: 0;
			list-style: none;
			margin: 0;
			padding: var(--space-2) var(--space-4);
			background: var(--surface);
			border-bottom: 1px solid var(--line);
		}

		.menu li a {
			display: flex;
			align-items: center;
			min-height: 48px;
			color: var(--ink);
			font-weight: var(--fw-bold);
			text-decoration: none;
		}

		.menu li + li a {
			border-top: 1px solid var(--line);
		}

		.menu li a.github {
			gap: var(--space-2);
		}
	}

	main {
		padding-top: var(--space-6);
		padding-bottom: var(--space-7);
	}

	footer {
		border-top: 1px solid var(--line);
		font-size: var(--fs-sm);
	}

	.dates {
		margin: 0;
	}

	.family h2 {
		margin: var(--space-4) 0 var(--space-2);
		font-size: var(--fs-sm);
		color: var(--ink);
	}

	.family ul {
		list-style: none;
		padding: 0;
		margin: 0 0 var(--space-4);
		display: grid;
		gap: var(--space-1);
	}
</style>
