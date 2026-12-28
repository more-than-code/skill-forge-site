<script lang="ts">
	// The frame of every page: Product Kit's header and footer (@more-than-code/product-kit-site). Its look is
	// the --site-* values in app.css; site-check's `frame` (site-check.config.mjs) checks it on the built pages.
	import '$lib/tokens/tokens.css';
	import '../app.css';
	import { SiteFooter, SiteHeader } from '@more-than-code/product-kit-site';
	import { FAMILY, REPO_URL, SIGN_IN_URL, SITE_NAME, SITE_REPO_URL, SUPPORT_EMAIL } from '$lib/links';
	import { snapshotDate } from '$lib/catalog';

	let { data, children } = $props();
</script>

<SiteHeader
	name={SITE_NAME}
	text={SITE_NAME}
	shortText="SKF Cloud"
	links={[
		{ href: '/skills', label: 'Skills', icon: 'skills' },
		{ href: '/docs', label: 'Docs', icon: 'docs' }
	]}
	github={{ href: REPO_URL, label: 'Skill Forge on GitHub' }}
	signIn={data.consoleLive ? { href: SIGN_IN_URL } : undefined}
>
	{#snippet logo()}<img class="mark" src="/favicon.svg" alt="" width="28" height="28" />{/snippet}
</SiteHeader>

<main class="wrap">
	{@render children()}
</main>

<SiteFooter privacy="/privacy" source={SITE_REPO_URL} email={SUPPORT_EMAIL} family={FAMILY} updated={data.siteUpdated}>
	Skill Forge's registry and <code>skf</code> CLI are open source under the Apache 2.0 licence:
	<a href={REPO_URL}>more-than-code/skill-forge</a>. Skill catalog as of {snapshotDate()}.
</SiteFooter>

<style>
	/* The mark's tile is a fixed dark slate; a hairline keeps its edge visible on the dark header. */
	.mark {
		border-radius: var(--r-sm);
		box-shadow: 0 0 0 1px var(--line-2);
	}

	main {
		padding-top: var(--space-6);
		padding-bottom: var(--space-7);
	}

	/* A docs page brings its own space above the title, and its navigation sits right under the header. */
	main:has(:global([data-site-docs-nav])) {
		padding-top: 0;
	}
</style>
