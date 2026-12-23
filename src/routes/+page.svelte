<script lang="ts">
	import Head from '$lib/Head.svelte';
	import { catalog } from '$lib/catalog';
	import { ACCESS_URL, REPO_URL } from '$lib/links';
	import WhereDiagram from '$lib/home/WhereDiagram.svelte';

	let { data } = $props();
	const byOthers = catalog.skills.filter((skill) => !skill.origin.official).length;
	// The forge loop. A stage that is not live yet is marked Coming: say only what ships. Evaluate needs
	// the console, so it is live only once the console accepts sign-ins.
	const loop: { name: string; status: 'live' | 'coming'; text: string; link?: { href: string; label: string } }[] = $derived([
		{
			name: 'Bring',
			status: 'live',
			text: 'Write down how your team already reviews, tests and ships, as skills you own.'
		},
		{
			name: 'Use',
			status: 'live',
			text: 'List the skills and versions each project accepts. A check tells you when a copy no longer matches.'
		},
		{
			name: 'Evaluate',
			status: data.consoleLive ? 'live' : 'coming',
			text: data.consoleLive
				? 'Give the same real task to two set-ups, such as with and without a skill. See which one passes, its cost and its time. Runs in Claude Projects (online workspaces for Claude), by invitation.'
				: 'Skill Forge Cloud will compare set-ups on the same real task, with and without a skill.',
			link: data.consoleLive ? { href: '/docs#test-a-skill', label: 'How to test a skill' } : undefined
		},
		{
			name: 'Evolve',
			status: 'live',
			text: 'Change a skill when real work shows a gap, and release the new version after a review.'
		},
		{
			name: 'Share',
			status: 'live',
			text: 'Offer a skill that works to the public catalog, for others to use or adapt.'
		}
	]);
</script>

<Head
	title="Skill Forge Cloud: keep the skills that help your coding agents"
	description={`A skill only matters if it works in your workflow. Keep the same skills in every project, for Claude Code, Codex, Copilot CLI and Grok Build${data.consoleLive ? ', and test whether a skill helps on your own work' : ''}.`}
	path="/"
/>

<section class="hero">
	<div class="hero-text">
		<h1>A skill only matters if it works in your workflow.</h1>
		<p class="lead">
			A skill is a written guide your coding agents follow, such as how your team reviews code.
			{#if data.consoleLive}Skill Forge lets you test whether one helps on your own work,
				<a href={ACCESS_URL}>by invitation for now</a>. It{:else}Skill Forge{/if}
			keeps the same skills in every project, for Claude Code, Codex, Copilot CLI and Grok Build.
		</p>
		<div class="actions">
			<a class="button primary" href="/skills">Browse skills</a>
			<a class="button" href="/docs#agents">Set up with your agent</a>
		</div>
	</div>
	{#if data.consoleLive}
		<div class="player">
			<!-- The cover: the film's own first frame, so pressing play changes nothing but the button and the note.
			     It lies over the waiting video, so every browser looks the same, lets clicks through to it, and goes
			     away once it plays (see .cover). The video's poster is an empty picture: without one, Chrome paints the
			     waiting video dark grey. -->
			<div class="cover" aria-hidden="true">
				<img src="/video/pitch-voice-3.webp" alt="" width="1920" height="1080" fetchpriority="high" />
				<span class="cover-note">Watch the video, 1 minute</span>
				<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="49" /><path d="M39 28v44l36-22z" /></svg>
			</div>
			<!-- preload="metadata": with "none", Chrome ignores a click on the picture and its play button. -->
			<!-- Every line the voice speaks is also on screen, so the text below stands in for captions. -->
			<!-- svelte-ignore a11y_media_has_caption -->
			<video controls playsinline preload="metadata" width="1920" height="1080" poster="/video/clear.svg" aria-label="Is this skill worth it? Skill Forge Cloud in one minute" aria-describedby="video-text">
				<source src="/video/pitch-voice-3.mp4" type="video/mp4" />
			</video>
		</div>
		<details class="more">
			<summary>Read what the video says</summary>
			<p id="video-text">
				Is this skill worth it? Your team keeps adding skills, and nobody knows which ones help. Skills in your
				account follow you into every session, needed or not. Copies drift apart between projects and tools. With Skill Forge, each project keeps one list of skills, and
				everyone works from the same checked copies. Then see which skills earn their place: give the same real
				task to two set-ups, and keep the one that passes for less. Compare a skill with no skill, with its
				previous version or with a similar skill. A skill only matters if it works in your workflow. The numbers
				and results in the video are illustrative.
			</p>
		</details>
	{/if}
</section>

<section aria-labelledby="value">
	<header class="section-head">
		<h2 id="value">What your team gets</h2>
	</header>
	<ul class="cases" role="list">
		{#if data.consoleLive}
			<li class="panel">
				<h3>Keep only the skills that help</h3>
				<p>Decide from results on your own work, not from a guess.</p>
			</li>
		{/if}
		<li class="panel">
			<h3>One way of working across the team</h3>
			<p>In each project, people and coding agents follow the same skills, whichever tool they use.</p>
		</li>
		<li class="panel">
			<h3>Improve a skill once</h3>
			<p>Every project can pick up the better version, so nobody fixes the same thing in each copy.</p>
		</li>
		<li class="panel">
			<h3>Cloud sessions that start ready</h3>
			<p>When Claude works on your project online, it starts with your skills, so nobody explains them again.</p>
		</li>
	</ul>
</section>

<section aria-labelledby="loop">
	<header class="section-head">
		<p class="eyebrow">The forge loop</p>
		<h2 id="loop">How a skill goes from your workflow to every project</h2>
		<p>
			Five steps, repeated as your work changes.
		</p>
	</header>
	<ol class="stages" role="list">
		{#each loop as stage, i (stage.name)}
			<li class="panel">
				<span class="step-num" aria-hidden="true">{i + 1}</span>
				{#if stage.status === 'coming'}<span class="status">Coming</span>{/if}
				<h3>{stage.name}</h3>
				<p>{stage.text}{#if stage.link}{' '}<a class="tap" href={stage.link.href}>{stage.link.label}</a>{/if}</p>
			</li>
		{/each}
	</ol>
</section>

<section class="agents" aria-labelledby="agents">
	<h2 id="agents">Use it from your coding agent</h2>
	{#if data.consoleLive}
		<p>
			Your coding agent connects through MCP, a standard way for agents to use other services. Ask it which skills
			fit a task, or to set up a test. It changes something only if you allow it.
		</p>
		<WhereDiagram />
	{:else}
		<p>Your coding agent can read the setup guide and set Skill Forge up in your project with you.</p>
	{/if}
	<p class="agents-actions"><a class="button" href={data.consoleLive ? '/docs#mcp' : '/docs#agents'}>How to connect your agent</a></p>
</section>

<section aria-labelledby="proof">
	<header class="section-head">
		<p class="eyebrow">Built this way</p>
		<h2 id="proof">Skills that started as real workflows</h2>
	</header>
	<div class="proof panel">
		<p>
			Most of our own {catalog.counts.skills - byOthers} public skills began as workflows their maintainer runs on real
			projects. The other {byOthers} are by other authors, named on each skill's page.
		</p>
		<p class="proof-actions">
			<a class="tap" href="{REPO_URL}/commits/main/inventory/skills">See how the skills changed</a>
		</p>
	</div>
</section>

<section aria-labelledby="compare">
	<header class="section-head">
		<p class="eyebrow">Where it fits</p>
		<h2 id="compare">How it compares with other skill tools</h2>
		<p>
			{data.consoleLive
				? 'Skill Forge keeps the same skills across coding agents, and tests them on real tasks from your own work.'
				: 'Skill Forge keeps the same skills across coding agents, and a check catches a copy that no longer matches the versions a project accepts.'}
			If your team only uses Claude Code, its plugins may be all you need.
		</p>
	</header>
	<table class="compare wide">
		<thead>
			<tr><th scope="col">Question</th><th scope="col">Skill Forge</th><th scope="col">Claude Code plugins</th><th scope="col">skills CLI (skills.sh)</th><th scope="col">OpenSkills</th><th scope="col">Skillry</th></tr>
		</thead>
		<tbody>
			{#if data.consoleLive}
				<tr>
					<th scope="row">Can I test whether a skill helps?</th>
					<td data-label="Skill Forge">Yes: on a real task from your own work, built with each set-up. A separate judge scores the results beside cost and time. Runs in Claude Projects today.</td>
					<td data-label="Claude Code plugins">Yes: on test cases written for the plugin, run with and without it, with a score, cost and time.</td>
					<td data-label="skills CLI (skills.sh)">None described in its docs.</td>
					<td data-label="OpenSkills">None described in its docs.</td>
					<td data-label="Skillry">None described in its docs.</td>
				</tr>
			{/if}
			<tr>
				<th scope="row">What does it manage?</th>
				<td data-label="Skill Forge">Skills, agent instructions and subagents.</td>
				<td data-label="Claude Code plugins">Skills, subagents, hooks and MCP servers, bundled as plugins.</td>
				<td data-label="skills CLI (skills.sh)">Skills.</td>
				<td data-label="OpenSkills">Skills, listed for agents in <code>AGENTS.md</code>.</td>
				<td data-label="Skillry">Ready-made skills, from Skillry and independent creators, for images, video, slides and web pages.</td>
			</tr>
			<tr>
				<th scope="row">Which agents?</th>
				<td data-label="Skill Forge">Claude Code, Codex, Copilot CLI and Grok Build.</td>
				<td data-label="Claude Code plugins">Claude Code; the same plugin format also installs on claude.ai and in Cowork, and the Agent SDK can load plugins.</td>
				<td data-label="skills CLI (skills.sh)">Claude Code, Codex, Cursor, OpenCode and many more.</td>
				<td data-label="OpenSkills">Claude Code, Cursor, Windsurf, Aider, Codex and any agent that reads <code>AGENTS.md</code>.</td>
				<td data-label="Skillry">Claude Code, Codex, Cursor, GitHub Copilot, Gemini CLI, OpenCode and more.</td>
			</tr>
		</tbody>
	</table>
	<details class="more">
		<summary>Three more questions: stale copies, fixed versions, licence</summary>
		<table class="compare wide">
			<thead>
				<tr><th scope="col">Question</th><th scope="col">Skill Forge</th><th scope="col">Claude Code plugins</th><th scope="col">skills CLI (skills.sh)</th><th scope="col">OpenSkills</th><th scope="col">Skillry</th></tr>
			</thead>
			<tbody>
				<tr>
					<th scope="row">How do I spot a stale copy?</th>
					<td data-label="Skill Forge">A check fails when a copy no longer matches the newest version your project accepts, so your build can catch it.</td>
					<td data-label="Claude Code plugins">Official marketplaces update on their own; for others you can switch that on.</td>
					<td data-label="skills CLI (skills.sh)">A check lists available updates and local changes.</td>
					<td data-label="OpenSkills">An update refreshes installed skills.</td>
					<td data-label="Skillry">Over MCP, your agent can check for updates; with its CLI you install again.</td>
				</tr>
				<tr>
					<th scope="row">How is a version pinned?</th>
					<td data-label="Skill Forge">Each project lists the versions it accepts and records exactly what it got.</td>
					<td data-label="Claude Code plugins">A marketplace can be pinned to a branch or tag; each plugin carries a version.</td>
					<td data-label="skills CLI (skills.sh)">A lockfile records a hash per skill, and the commit for skills from git.</td>
					<td data-label="OpenSkills">Skills install into the project, where they can be versioned with it.</td>
					<td data-label="Skillry">Its CLI installs the latest version.</td>
				</tr>
				<tr>
					<th scope="row">License or price</th>
					<td data-label="Skill Forge">Registry and CLI: Apache 2.0.{#if data.consoleLive}{' '}Skill Forge Cloud is a hosted service, by invitation for now.{/if}</td>
					<td data-label="Claude Code plugins">Part of Claude Code.</td>
					<td data-label="skills CLI (skills.sh)">MIT.</td>
					<td data-label="OpenSkills">Apache 2.0.</td>
					<td data-label="Skillry">Free skills; paid ones by plan or one at a time.</td>
				</tr>
			</tbody>
		</table>
	</details>
	<p class="note">
		From each tool's own documentation, checked 23 December 2026:
		<a href="https://code.claude.com/docs/en/discover-plugins">Claude Code plugins</a>
		(<a href="https://code.claude.com/docs/en/plugins-reference">reference</a>, <a href="https://code.claude.com/docs/en/plugin-evals">testing</a>),
		<a href="https://github.com/vercel-labs/skills">skills CLI</a>,
		<a href="https://github.com/numman-ali/openskills">OpenSkills</a> and
		<a href="https://skillry.dev/learn/agents/claude-code">Skillry</a>
		(<a href="https://skillry.dev/pricing">pricing</a>, <a href="https://skillry.dev/creators">creators</a>).
		<a href="https://github.com/more-than-code/skill-forge/issues">Tell us</a> if something here is out of date.
	</p>
</section>

{#if data.consoleLive}
	<section aria-labelledby="console">
		<h2 id="console">See which skills get used</h2>
		<p>
			Connect a Claude Project, and Skill Forge Cloud shows which skills it uses. It is open by invitation for now.
		</p>
		<a class="button" href={ACCESS_URL}>Ask for access on GitHub</a>
	</section>
{/if}

<section class="band panel" aria-labelledby="start">
	<h2 id="start">Start with one skill</h2>
	<p>Pick a skill and try it on one task, with nothing to install. Keep it in your project if it helps.</p>
	<p class="band-actions">
		<a class="button primary" href="/skills">Browse all {catalog.counts.skills} skills</a>
		<a class="button" href="/docs">Read the docs</a>
	</p>
</section>

<style>
	section {
		margin-bottom: var(--space-8);
	}

	.hero {
		padding-top: var(--space-5);
	}

	/* Always light, like the film, also in the dark theme. */
	.player {
		position: relative;
		isolation: isolate;
		aspect-ratio: 16 / 9;
		container-type: inline-size;
		color-scheme: light;
		overflow: hidden;
		margin-top: var(--space-6);
		border-radius: var(--r-lg);
		border: 1px solid var(--line-strong);
		/* The cover again, for the moment between pressing play and the film's first frame. */
		background: var(--surface-2) url('/video/pitch-voice-3.webp') 0 0 / 100% 100%;
	}

	.player video {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}

	.cover {
		position: absolute;
		inset: 0;
		color: var(--ink);
	}

	.cover img {
		display: block;
		width: 100%;
		height: 100%;
	}

	/* In the free strip above the film's title. */
	.cover-note {
		position: absolute;
		inset: 4.5% 0 auto;
		text-align: center;
		font-size: min(3.6cqw, 1.5rem);
		font-weight: 600;
		line-height: 1.2;
	}

	.cover svg {
		display: none;
		position: absolute;
		inset: 0;
		margin: auto;
		width: 13cqw;
	}

	/* Safari greys the waiting video, and Safari, Firefox and phones draw their own play button on it, so the
	   picture and our button lie over all that. A click goes through to the video, which plays. The endless
	   delay keeps the cover away when the video is paused later. */
	@supports selector(:has(video:playing)) {
		.cover {
			z-index: 1;
			background: var(--surface-2);
			pointer-events: none;
			transition: visibility 0s 1000000s;
		}

		.cover svg {
			display: block;
		}

		/* The bottom strip takes the clicks meant for controls nobody can see yet. */
		.cover::after {
			content: '';
			position: absolute;
			inset: auto 0 0;
			height: min(30%, 5rem);
			pointer-events: auto;
		}

		.player:has(video:playing) .cover {
			visibility: hidden;
			transition: none;
		}

		/* A keyboard user sees the video's own controls, and where the focus is. */
		.player:has(video:focus-visible) .cover {
			z-index: auto;
		}
	}

	/* Chrome and Edge, known by -webkit-app-region. On a touch screen a tap on the video doesn't play it, so
	   there the cover stays behind the video and its controls. Our button shows wherever a mouse is the main
	   pointer; a phone draws its own. */
	@supports (-webkit-app-region: none) {
		@media (any-pointer: coarse) {
			.cover {
				z-index: auto;
			}

			.cover svg {
				display: none;
			}
		}

		@media (hover: hover) and (pointer: fine) {
			.cover svg {
				display: block;
			}
		}
	}

	.cover circle {
		fill: var(--accent);
	}

	.cover path {
		fill: var(--ink);
	}

	.hero .more p {
		max-width: 48rem;
		color: var(--ink-2);
	}

	/* Display size only in the hero, smaller on phones. */
	.hero h1 {
		font-size: clamp(var(--fs-3xl), 4.6vw, var(--fs-5xl));
		margin: 0 0 var(--space-4);
		max-width: 26ch;
	}

	.lead {
		font-size: var(--fs-lg);
		color: var(--ink-2);
		max-width: 68ch;
		margin: 0;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-5);
		margin-top: var(--space-5);
	}

	/* The second-ranked path (after browsing skills): a highlighted pointer to the docs. */
	.agents h2 {
		margin-top: 0;
	}

	.agents p {
		max-width: 48rem;
	}

	.agents {
		padding: var(--space-6);
		border-radius: var(--r-lg);
		box-shadow: inset 0 0 0 2px var(--accent);
		outline: 1px solid transparent;
	}

	.agents-actions {
		margin: var(--space-4) 0 0;
	}

	.more {
		margin-top: var(--space-4);
	}

	.more summary {
		min-height: 44px; /* off-scale: touch target */
		padding: var(--space-3) 0;
		font-weight: var(--fw-bold);
		cursor: pointer;
	}

	.more summary:focus-visible {
		outline: var(--focus-width) solid var(--focus);
		outline-offset: var(--focus-offset);
		border-radius: var(--r-sm);
	}

	.more table {
		margin-top: var(--space-3);
	}

	.stages {
		list-style: none;
		padding: 0;
		margin: 0;
		display: grid;
		gap: var(--space-3);
	}

	/* One row per step: number, name, what happens, status. On a phone the text goes under the name. */
	.stages li {
		display: grid;
		grid-template-columns: auto 6rem minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--space-2) var(--space-4);
		padding: var(--space-4);
	}

	.stages h3,
	.stages p {
		margin: 0;
	}

	.stages .status {
		order: 1;
	}

	.stages p {
		color: var(--ink-2);
	}

	.status {
		padding: 0 var(--space-2);
		border-radius: var(--r-pill);
		font-size: var(--fs-xs);
		font-weight: var(--fw-bold);
		color: var(--ink);
		background: var(--warning-wash);
	}

	.proof {
		padding: var(--space-5);
		max-width: 48rem;
	}

	.proof p {
		margin: 0;
	}

	.proof .proof-actions {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-5);
		margin-top: var(--space-4);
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

	.step-num {
		display: inline-grid;
		place-items: center;
		width: 28px;
		height: 28px;
		border-radius: var(--r-pill);
		background: var(--accent-wash);
		color: var(--accent-ink);
		font-weight: var(--fw-bold);
		font-size: var(--fs-sm);
	}

	.band {
		padding: var(--space-6);
		background: var(--accent-wash);
	}

	.band h2 {
		margin-top: 0;
	}

	.band-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-5);
		margin: var(--space-5) 0 0;
	}

	@media (max-width: 960px) {
		.agents {
			padding: var(--space-4);
		}
	}

	@media (max-width: 640px) {
		.stages li a {
			display: flex;
			align-items: center;
			width: fit-content;
		}

		.stages li {
			grid-template-columns: auto minmax(0, 1fr) auto;
		}

		.stages p {
			grid-column: 1 / -1;
			order: 2;
		}
	}
</style>
