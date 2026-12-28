<script lang="ts">
	// The basics only: install, set up with an agent, and links to the full documentation on GitHub.
	import { DocsNav } from '@more-than-code/product-kit-site';
	import Head from '$lib/Head.svelte';
	import { findSkill } from '$lib/catalog';
	import { ACCESS_URL, AGENT_PROMPT, INSTALL_COMMAND, MCP_URL, REPO_URL, SUPPORT_EMAIL, keepCommands } from '$lib/links';
	import ArchitectureDiagram from '$lib/home/ArchitectureDiagram.svelte';

	let { data } = $props();
	// The install steps' example skill: its commands are the ones its own page shows under "Keep it in your repo".
	const firstSkill = findSkill('security-baseline')?.name ?? 'security-baseline';
	// The details live in the repository, one place to read and to change them; this page only points there.
	const doc = (path: string) => `${REPO_URL}/blob/main/${path}`;
	const guides = [
		{ title: 'Quick start', line: 'Declare skills in skill-forge.json, sync the copies, commit the lockfile, check for drift in CI.', url: doc('README.md#quick-start') },
		{ title: 'Every skf command', line: 'Profiles, version ranges, agent instructions per project, and adding or updating a skill.', url: doc('docs/CLI.md') },
		{ title: 'Claude cloud threads', line: 'Set up a Claude Project so each new thread starts with your rules and skills.', url: doc('docs/CLOUD-THREADS.md') },
		{ title: 'Rules', line: 'The workflow rules a project can switch on or off.', url: doc('docs/RULES.md') },
		{ title: 'Design', line: 'The architecture, the decisions behind it and the roadmap.', url: doc('docs/DESIGN.md') },
		{ title: 'Contribute', line: 'Propose a skill or a fix through a pull request.', url: doc('CONTRIBUTING.md') }
	];
	// The side navigation: every h2 below, in order. The guard compares them.
	const sections = $derived([
		{ id: 'install', label: 'Install' },
		{ id: 'agents', label: 'Set up with your agent' },
		...(data.consoleLive ? [{ id: 'test-a-skill', label: 'Test a skill' }] : []),
		{ id: 'parts', label: 'How the parts fit' },
		{ id: 'cloud-sessions', label: 'Claude cloud sessions' },
		{ id: 'guides', label: 'Read more on GitHub' }
	]);
</script>

<Head
	title="Docs · Skill Forge Cloud"
	description="How Skill Forge works in your repository: install the CLI, set it up with your coding agent, and find the full documentation on GitHub."
	path="/docs"
/>

<DocsNav {sections} script="/docs-nav.js">
<header class="page-head">
	<h1>Docs</h1>
	<p class="lead">The basics to get started. The full documentation is on GitHub, next to the code.</p>
</header>

<section aria-labelledby="install">
	<h2 id="install">Install skf and pin your first skill</h2>
	<ol class="install-steps">
		<li>Install the CLI (Node 18 or later):<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
				<pre tabindex="0" aria-label="Code example"><code>{INSTALL_COMMAND}</code></pre></li>
		<li><strong>Keep it in your repo:</strong> create <code>skill-forge.json</code>, pin a skill and copy it in:<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
				<pre tabindex="0" aria-label="Code example"><code>{keepCommands(firstSkill).slice(1).join('\n')}</code></pre></li>
	</ol>
	<p>
		Every skill page shows the same commands for that skill, and a <strong>Try it once</strong> prompt for using it
		in one task without installing it.
	</p>
</section>

<section class="agents" aria-labelledby="agents">
	<header class="section-head">
		<p class="eyebrow">Set up with your agent</p>
		<h2 id="agents">Let your coding agent do the setup</h2>
		<p>
			Your agent can read the same guide you are reading, as plain text, and set Skill Forge up in your repo
			with you. First, what it can and cannot do.
		</p>
	</header>
	<ul class="limits" role="list">
		<li><code>skf sync</code> copies skill files into your repo and writes the lockfile. It runs no skill code.</li>
		<li>Every copy is pinned by version and SHA-256 hash, so a review shows exactly what your agent will read.</li>
		{#if data.consoleLive}
			<li>Over MCP, the agent acts as you, with your console role, in one organization. It changes anything only if you allow changes when you connect it.</li>
			<li>It never creates a token: it hands you a console link, and you paste the token into your environment's settings, not into a chat.</li>
		{/if}
	</ul>
	<div class="guides">
		<article class="guide panel">
			<h3>Point your agent at the guide</h3>
			<p>Paste this into your agent's chat. The guide lists the setup steps and every skill in the catalog.</p>
			<p class="paste" aria-label="Prompt to paste">{AGENT_PROMPT}</p>
			<p class="guide-actions"><a class="button" href="/llms.txt">Read the guide (llms.txt)</a></p>
			<p class="guide-note">
				Need a skill for just one task? Paste its <strong>Try it once</strong> prompt. Your agent reads the skill,
				uses it for that task, and nothing is added to your repo. See <a href="/skills/{firstSkill}">{firstSkill}</a>.
			</p>
		</article>
		{#if data.consoleLive}
			<article class="guide panel" id="mcp">
				<h3>Connect Skill Forge Cloud over MCP</h3>
				<p>Let your agent find skills that fit a task, see which ones your sessions load, compare set-ups on one task, and manage projects as you would in the console.</p>
				<dl class="facts">
					<dt>Server URL</dt>
					<dd><span class="paste">{MCP_URL}</span></dd>
					<dt>Transport</dt>
					<dd>Streamable HTTP</dd>
					<dt>Sign-in</dt>
					<dd>OAuth, by invitation for now. You sign in with GitHub on the console's consent page and choose the organization, the projects, and whether to allow changes.</dd>
				</dl>
				<p class="guide-note">Setup commands and the full tool list are in <a href="/llms.txt">the guide</a>.</p>
			</article>
		{/if}
	</div>
</section>

{#if data.consoleLive}
	<!-- The short form of skill-forge-cloud docs/EVALUATE.md. -->
	<section aria-labelledby="test-a-skill">
		<header class="section-head">
			<h2 id="test-a-skill">Test a skill on your own work</h2>
			<p>
				Build one real task twice, once on each side, and compare the results. For now this runs in Claude Project threads
				that send their usage to Skill Forge Cloud and are connected to it <a href="#mcp">over MCP</a>. Skill Forge Cloud is
				by invitation only for now. To ask for an invitation, email <a href={ACCESS_URL}>{SUPPORT_EMAIL}</a> with your
				GitHub username.
			</p>
		</header>
		<ol class="install-steps">
			<li><strong>Describe the task.</strong> In the console, an owner or admin opens the project's Evaluate section and picks New evaluation: the task, how to tell it is done, and the sides, such as with and without a skill.</li>
			<li><strong>Build each side.</strong> Paste the line shown for each side into a new Claude Project thread. Its agent builds the task there.</li>
			<li><strong>Judge it.</strong> Paste the judge's line into another new thread, which took no part in the work. It checks each result against your criteria.</li>
			<li><strong>Compare.</strong> The evaluation's page shows which side passes, its cost at list prices, and its working time.</li>
		</ol>
		<p>You can compare two models or tech stacks the same way.</p>
	</section>
{/if}

<section aria-labelledby="parts">
	<header class="section-head">
		<h2 id="parts">How the parts fit together</h2>
	</header>
	<p>
		{#if data.consoleLive}
			Skill Forge Cloud holds the skill catalog and your organization's private skills. For now, the text of our
			public skills, instructions and subagents still comes from our open repository on GitHub, and third-party
			skills from their authors' repositories.
		{:else}
			The registry is our open collection of skills, kept in git on GitHub.
		{/if}
	</p>
	<ArchitectureDiagram cloudLive={data.consoleLive} />
</section>

<!-- The short form of skill-forge docs/HARNESS.md; /harness redirects here (static/_redirects). -->
<section aria-labelledby="cloud-sessions">
	<header class="section-head">
		<h2 id="cloud-sessions">How Claude cloud sessions stay up to date</h2>
		<p>
			In Claude Projects and cloud sessions, one setup script takes care of your rules and skills. You add it to the
			environment once, and nobody copies files by hand.
		</p>
	</header>
	<ul class="limits" role="list">
		<li><strong>Start ready:</strong> a new session has the skills your repositories list and the shared rules.</li>
		<li><strong>Stay current:</strong> each new session checks for a newer release and updates its copies. A skill you edited is left alone.</li>
		<li><strong>Find problems:</strong> ask your agent to check the setup, and it says what is wrong and who can fix it.</li>
		<li><strong>Ask first:</strong> it never adds a skill nobody asked for. A new skill waits for your yes.</li>
		{#if data.consoleLive}
			<li>
				<strong>Record use, if you switch it on:</strong> Skill Forge Cloud gets details such as which skills were
				installed and used, when, in which repository and for which work item, the model and the token counts. It
				never gets your prompts, the answers or file paths.
			</li>
		{/if}
	</ul>
	<p><a href={doc('docs/HARNESS.md')}>How each part works, on GitHub</a></p>
</section>

<section aria-labelledby="guides">
	<header class="section-head">
		<h2 id="guides">Read more on GitHub</h2>
	</header>
	<ul class="cases" role="list">
		{#each guides as guide (guide.title)}
			<li class="panel">
				<h3><a href={guide.url}>{guide.title}</a></h3>
				<p>{guide.line}</p>
			</li>
		{/each}
	</ul>
</section>
</DocsNav>

<style>
	section {
		margin-bottom: var(--space-8);
	}

	.lead {
		font-size: var(--fs-lg);
		color: var(--ink-2);
		max-width: 68ch;
		margin: 0;
	}

	/* A highlighted section: the home page and the header link to it. */
	.agents {
		padding: var(--space-6);
		border-radius: var(--r-lg);
		box-shadow: inset 0 0 0 2px var(--accent);
		outline: 1px solid transparent;
	}

	.limits {
		margin: 0 0 var(--space-5);
		padding-left: var(--space-5);
		display: grid;
		gap: var(--space-2);
		max-width: 48rem;
	}

	.guides {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 360px), 1fr));
		gap: var(--space-4);
	}

	.guide {
		padding: var(--space-5);
		min-width: 0;
	}

	.guide h3 {
		margin: 0 0 var(--space-2);
	}

	.guide p {
		margin: 0 0 var(--space-3);
		color: var(--ink-2);
	}

	/* No copy button on a page without JavaScript: one click selects the whole prompt or URL. */
	.paste {
		user-select: all;
		font-family: var(--font-mono);
		font-size: var(--fs-sm);
		color: var(--ink);
		overflow-wrap: anywhere;
	}

	p.paste {
		padding: var(--space-3) var(--space-4);
		background: var(--surface-2);
		border-radius: var(--r-md);
	}

	.guide .guide-actions,
	.guide .guide-note {
		margin: var(--space-4) 0 0;
	}

	.facts {
		margin: 0;
		display: grid;
		grid-template-columns: max-content minmax(0, 1fr);
		gap: var(--space-2) var(--space-4);
	}

	.facts dt {
		font-weight: var(--fw-bold);
	}

	.facts dd {
		margin: 0;
		color: var(--ink-2);
	}

	.cases {
		list-style: none;
		padding: 0;
		margin: 0;
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr));
		gap: var(--space-4);
	}

	.cases li {
		padding: var(--space-5);
	}

	.cases h3 {
		margin: 0 0 var(--space-2);
	}

	.cases p {
		margin: 0;
		color: var(--ink-2);
	}

	.install-steps li {
		min-width: 0;
	}

	.install-steps {
		padding-left: var(--space-5);
		display: grid;
		gap: var(--space-3);
	}

	.install-steps pre {
		margin-top: var(--space-2);
		background: var(--surface);
	}

	@media (max-width: 960px) {
		.agents {
			padding: var(--space-4);
		}

		.facts {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	.page-head {
		margin-bottom: var(--space-8);
	}

</style>
