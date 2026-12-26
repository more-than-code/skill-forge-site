<script lang="ts">
	// What this website records about a visit. Joe approves this wording; the facts behind each line are in README.md, "Privacy page".
	import Head from '$lib/Head.svelte';
	import { CLOUDFLARE_PRIVACY_URL, CONSOLE_PRIVACY_URL, CONSOLE_TERMS_URL, GOATCOUNTER_PRIVACY_URL, REPO_URL } from '$lib/links';

	let { data } = $props();
</script>

<Head
	title="Privacy · Skill Forge Cloud"
	description="What the Skill Forge Cloud website records when you visit: how visits are counted, and what happens to your IP address."
	path="/privacy"
/>

<div class="prose">
	<h1>Privacy</h1>
	<p class="lead">We count visits to this website to learn which pages people read. This page says what that records.</p>

	<h2>What we count</h2>
	<p>We use a service called GoatCounter. When you open a page, your browser sends it:</p>
	<ul>
		<li>the page's title and address, including any search words in the address</li>
		<li>the address of the page that brought you here, if your browser shares it</li>
		<li>the size of your screen and its pixel density (GoatCounter keeps only the width)</li>
		<li>whether your browser looks automated, so that robots are left out of the count</li>
	</ul>
	<p>
		Your browser also sends its name and version, your operating system and your IP address, as it does to every
		website. GoatCounter uses the IP address to work out your country, and your region if you are in the US, Russia or
		China.
	</p>

	<h2>Cookies and your IP address</h2>
	<p>
		Counting visits sets no cookies. To avoid counting the same visit twice, GoatCounter keeps your IP address and
		browser details for a short time, less than a day. Read
		<a href={GOATCOUNTER_PRIVACY_URL}>GoatCounter's privacy policy</a>.
	</p>

	<h2>Hosting</h2>
	<p>
		Cloudflare hosts this website, so it also receives your IP address when you open a page. Read
		<a href={CLOUDFLARE_PRIVACY_URL}>Cloudflare's privacy policy</a>.
	</p>

	{#if data.consoleLive}
		<h2>The console</h2>
		<p>
			This page covers this website only. The console, where you sign in to Skill Forge Cloud, has its own
			<a href={CONSOLE_PRIVACY_URL}>privacy page</a> and <a href={CONSOLE_TERMS_URL}>terms</a>.
		</p>
	{/if}

	<h2>Questions</h2>
	<p><a href={`${REPO_URL}/issues`}>Ask on GitHub</a>. Questions there are public.</p>
</div>

<style>
	.prose {
		max-width: 68ch;
	}

	h2 {
		margin: var(--space-6) 0 var(--space-2);
		font-size: var(--fs-xl);
	}
</style>
