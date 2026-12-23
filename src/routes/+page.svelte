<script lang="ts">
	import Head from '$lib/Head.svelte';
	import { catalog } from '$lib/catalog';
	import { REPO_URL, SIGN_IN_URL } from '$lib/links';
	import WhereDiagram from '$lib/home/WhereDiagram.svelte';

	let { data } = $props();
	// The forge loop. Each stage is live or coming, marked on its card: say only what ships. Evaluate needs
	// the console, so it is live only once the console accepts sign-ins.
	const statusLabel = { live: 'Live', coming: 'Coming' } as const;
	const loop: { name: string; status: 'live' | 'coming'; text: string }[] = $derived([
		{
			name: 'Bring',
			status: 'live',
			text: 'Start from how you already work. Write down how your team reviews, tests, ships and operates, as skills that you own.'
		},
		{
			name: 'Use',
			status: 'live',
			text: 'List the skills each project needs. Your coding agents read the same checked copies, and Claude cloud sessions start with them.'
		},
		{
			name: 'Evaluate',
			status: data.consoleLive ? 'live' : 'coming',
			text: data.consoleLive
				? 'Compare set-ups on the same real task: a skill against no skill, its previous version or a similar skill, or two models or tech stacks. Skill Forge Cloud shows which one passes, what it cost and how long it took.'
				: 'Skill Forge Cloud will compare set-ups on the same real task, with and without a skill.'
		},
		{
			name: 'Evolve',
			status: 'live',
			text: 'Improve the skill as it meets real work, and release a new version after a review. Projects that accept it pick it up on their next sync.'
		},
		{
			name: 'Share',
			status: 'live',
			text: 'Offer what works to the public registry. Once it is accepted, others use it as it is or adapt it to their own workflow.'
		}
	]);
</script>

<Head
	title="Skill Forge Cloud: engineering skills for AI coding agents"
	description="Bring your own skills. Skill Forge is a registry for agent engineering: use your skills in Claude Code, Codex, Copilot CLI and Grok Build, versioned and locked, then evolve and share them."
	path="/"
/>

<section class="hero">
	<div class="hero-text">
		<h1>A skill only matters if it works in your workflow.</h1>
		<p class="lead">
			Skill Forge keeps your team's skills in order: every project and every coding agent works from the same
			checked copies{data.consoleLive ? ', and you can see which skills are worth keeping' : ''}. Bring the skills you
			already rely on. Works with Claude Code, Codex, Copilot CLI and Grok Build.
		</p>
		<div class="actions">
			<a class="button primary" href="/skills">Browse skills</a>
			<a class="button" href="/docs#agents">Set up with your agent</a>
		</div>
	</div>
	{#if data.consoleLive}
		<div class="player">
			<!-- The video's first picture, drawn in the page: it shows with the headline, before anything has loaded.
			     It lies over the waiting video, so every browser looks the same, lets clicks through to it, and goes
			     away once it plays (see .cover). The video's poster is an empty picture: without one, Chrome paints the
			     waiting video dark grey. -->
			<div class="cover" aria-hidden="true">
				<div class="cover-text">
					<span class="cover-note">Watch the video, about 1 minute</span>
					<span class="cover-title">Is this skill worth it?</span>
				</div>
				<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" /><path d="M39 28v44l36-22z" /></svg>
			</div>
			<!-- preload="metadata": with "none", Chrome ignores a click on the picture and its play button. -->
			<!-- Every line the voice speaks is also on screen, so the text below stands in for captions. -->
			<!-- svelte-ignore a11y_media_has_caption -->
			<video controls playsinline preload="metadata" width="1920" height="1080" poster="/video/clear.svg" aria-label="Is this skill worth it? Skill Forge Cloud in about a minute" aria-describedby="video-text">
				<source src="/video/pitch-voice.mp4" type="video/mp4" />
			</video>
		</div>
		<details class="more">
			<summary>Read what the video says</summary>
			<p id="video-text">
				Is this skill worth it? Your team keeps adding skills, and nobody knows which ones help. Skills in your
				account follow you into every session, needed or not. Copies drift apart between projects and tools, and
				every tool sets up a session its own way. With Skill Forge, each project keeps one list of skills, and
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
				<h3>Know which skills are worth it</h3>
				<p>Compare a skill with no skill, its previous version or a similar one on your own work, and keep the one that passes for less.</p>
			</li>
		{/if}
		<li class="panel">
			<h3>One list of skills per project</h3>
			<p>Everyone on the team, and every coding agent they use, works from the same checked copies.</p>
		</li>
		<li class="panel">
			<h3>Review a change once</h3>
			<p>A change to a skill is reviewed in one place, then reaches your projects as a new version.</p>
		</li>
		<li class="panel">
			<h3>Cloud sessions that start ready</h3>
			<p>Set it up once, and each new Claude cloud session or Project thread starts with the skills your projects list.</p>
		</li>
	</ul>
</section>

<section aria-labelledby="loop">
	<header class="section-head">
		<p class="eyebrow">The forge loop</p>
		<h2 id="loop">How a skill goes from your workflow to every project</h2>
		<p>
			Skill Forge is for growing your own skills from practice: write them, use the same version in
			every project, {data.consoleLive ? 'check that they help, ' : ''}improve them and share them.
		</p>
	</header>
	<ol class="stages" role="list">
		{#each loop as stage, i (stage.name)}
			<li class="panel">
				<p class="stage-head">
					<span class="step-num" aria-hidden="true">{i + 1}</span>
					<span class="status {stage.status}">{statusLabel[stage.status]}</span>
				</p>
				<h3>{stage.name}</h3>
				<p>{stage.text}</p>
			</li>
		{/each}
	</ol>
</section>

<section class="agents" aria-labelledby="agents">
	<h2 id="agents">Use it from your coding agent</h2>
	{#if data.consoleLive}
		<p>
			Skill Forge Cloud works with your coding agent through MCP. Ask in plain words which skills your team uses,
			which ones fit a task, or to compare two set-ups for you.
		</p>
		<WhereDiagram />
	{:else}
		<p>Your coding agent can read the setup guide and set Skill Forge up in your project with you.</p>
	{/if}
	<p class="agents-actions"><a class="button" href="/docs#agents">How to connect your agent</a></p>
</section>

<section aria-labelledby="proof">
	<header class="section-head">
		<p class="eyebrow">Built this way</p>
		<h2 id="proof">Skills that started as real workflows</h2>
	</header>
	<div class="proof panel">
		<p>
			The {catalog.counts.skills} public skills were not written as templates. Most began as workflows their
			maintainer runs on real projects (reviewing changes, keeping secrets out of commits, releasing,
			moving work from a laptop to cloud agent sessions) and were revised as they met real work. The
			registry's git history shows each change.
		</p>
		<p class="proof-actions">
			<a class="tap" href="{REPO_URL}/commits/main/inventory/skills">See how the skills changed</a>
			<a class="tap" href="/skills">Browse the skills</a>
		</p>
	</div>
</section>

<section aria-labelledby="compare">
	<header class="section-head">
		<p class="eyebrow">Where it fits</p>
		<h2 id="compare">How it compares with other skill tools</h2>
		<p>
			The tools below also install skills, and several can pin a version. What Skill Forge adds is one place for
			skills, agent instructions and subagents together, and a check that catches a stale copy. They work side by
			side. If your team only uses Claude Code and installs others' skills, its plugin marketplaces may be all you
			need. Skillry is further away still: a catalog of ready-made skills for creative output such as images,
			video and slides.
		</p>
	</header>
	<table class="compare wide">
		<thead>
			<tr><th scope="col">Question</th><th scope="col">Skill Forge</th><th scope="col">Claude Code plugins</th><th scope="col">skills CLI (skills.sh)</th><th scope="col">OpenSkills</th><th scope="col">Skillry</th></tr>
		</thead>
		<tbody>
			<tr>
				<th scope="row">What does it manage?</th>
				<td data-label="Skill Forge">Skills, agent instructions and subagents.</td>
				<td data-label="Claude Code plugins">Skills, subagents, hooks and MCP servers, bundled as plugins.</td>
				<td data-label="skills CLI (skills.sh)">Skills.</td>
				<td data-label="OpenSkills">Skills, listed for agents in <code>AGENTS.md</code>.</td>
				<td data-label="Skillry">Ready-made skills from the Skillry team, for images, video, slides and web pages.</td>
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
		<summary>Four more questions: stale copies, pinning, checking a release, licence</summary>
		<table class="compare wide">
			<thead>
				<tr><th scope="col">Question</th><th scope="col">Skill Forge</th><th scope="col">Claude Code plugins</th><th scope="col">skills CLI (skills.sh)</th><th scope="col">OpenSkills</th><th scope="col">Skillry</th></tr>
			</thead>
			<tbody>
				<tr>
					<th scope="row">How do I spot a stale copy?</th>
					<td data-label="Skill Forge">A check fails when a copy is stale, so your build can catch it.</td>
					<td data-label="Claude Code plugins">You update a plugin yourself; official marketplaces update on their own.</td>
					<td data-label="skills CLI (skills.sh)">A check lists available updates.</td>
					<td data-label="OpenSkills">An update refreshes installed skills.</td>
					<td data-label="Skillry">None described in its docs.</td>
				</tr>
				<tr>
					<th scope="row">How is a version pinned?</th>
					<td data-label="Skill Forge">Each project lists the versions it accepts and records exactly what it got.</td>
					<td data-label="Claude Code plugins">A marketplace can be pinned to a branch or tag; each plugin carries a version.</td>
					<td data-label="skills CLI (skills.sh)">A lockfile records a hash per skill, and the commit for skills from git.</td>
					<td data-label="OpenSkills">Skills install into the project, where they can be versioned with it.</td>
					<td data-label="Skillry">Its CLI installs a chosen skill version.</td>
				</tr>
				<tr>
					<th scope="row">Can I check the whole registry before a release?</th>
					<td data-label="Skill Forge">Yes: one check covers every skill and fails on stale records or bad details.</td>
					<td data-label="Claude Code plugins">Per plugin: a check covers its details and file paths.</td>
					<td data-label="skills CLI (skills.sh)">None described in its docs.</td>
					<td data-label="OpenSkills">None described in its docs.</td>
					<td data-label="Skillry">None described in its docs.</td>
				</tr>
				<tr>
					<th scope="row">License or price</th>
					<td data-label="Skill Forge">Apache 2.0.</td>
					<td data-label="Claude Code plugins">Part of Claude Code.</td>
					<td data-label="skills CLI (skills.sh)">MIT.</td>
					<td data-label="OpenSkills">Apache 2.0.</td>
					<td data-label="Skillry">Free skills, plus a paid Pro plan for premium skills.</td>
				</tr>
			</tbody>
		</table>
	</details>
	<p class="note">
		From each tool's own documentation, checked 28 November 2026:
		<a href="https://code.claude.com/docs/en/discover-plugins">Claude Code plugins</a>
		(<a href="https://code.claude.com/docs/en/plugins-reference">reference</a>),
		<a href="https://github.com/vercel-labs/skills">skills CLI</a>,
		<a href="https://github.com/numman-ali/openskills">OpenSkills</a> and
		<a href="https://skillry.dev/learn/agents/claude-code">Skillry</a>
		(<a href="https://skillry.dev/pricing">pricing</a>).
		<a href="https://github.com/more-than-code/skill-forge/issues">Tell us</a> if something here is out of date.
	</p>
</section>

{#if data.consoleLive}
	<section aria-labelledby="console">
		<h2 id="console">Your own usage</h2>
		<p>
			Sign in with GitHub to create the tokens that let your environments send usage to Skill Forge Cloud,
			then see which skills your agents load.
		</p>
		<a class="button primary" href={SIGN_IN_URL}>Sign in with GitHub</a>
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
		background: var(--surface-2);
	}

	.player video {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}

	/* The words end above the middle, where the play button is. */
	.cover {
		position: absolute;
		inset: 0;
		color: var(--ink);
		text-align: center;
	}

	.cover-text {
		position: absolute;
		inset: auto 0 calc(50% + max(2.4rem, 8.5cqw));
		display: flex;
		flex-direction: column;
		gap: 1.5cqw;
	}

	.cover-title {
		font-size: 6.5cqw;
		font-weight: 700;
		line-height: 1.1;
	}

	.cover-note {
		font-size: 3.6cqw;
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
		padding: var(--space-2) 0;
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
		grid-template-columns: repeat(5, minmax(0, 1fr));
		gap: var(--space-3);
	}

	.stages li {
		padding: var(--space-4);
	}

	.stages h3 {
		margin: var(--space-3) 0 var(--space-2);
	}

	.stages p {
		margin: 0;
		color: var(--ink-2);
	}

	.stage-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.status {
		padding: 0 var(--space-2);
		border-radius: var(--r-pill);
		font-size: var(--fs-xs);
		font-weight: var(--fw-bold);
		color: var(--ink);
	}

	.status.live {
		background: var(--good-wash);
	}

	.status.coming {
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
		.stages {
			grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
		}

		.agents {
			padding: var(--space-4);
		}
	}
</style>
