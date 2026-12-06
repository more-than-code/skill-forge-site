<script lang="ts">
	import Head from '$lib/Head.svelte';
	import HarnessDiagram from '$lib/harness/HarnessDiagram.svelte';
	import { REPO_URL } from '$lib/links';

	let { data } = $props();

	// Each claim here traces to skill-forge main: bin/skf-cloud.mjs, README "Claude Project threads",
	// docs/THREAD-REFRESH.md, docs/THREAD-SKILLS-LINE.md and docs/CLOUD-USAGE.md. Usage push needs a token
	// from the console, so it is Coming until CONSOLE_LIVE=1, like Evaluate on the home page.
	const doc = (path: string) => `${REPO_URL}/blob/main/${path}`;
	type Part = {
		id: string;
		name: string;
		live: boolean;
		does: string;
		runs: string;
		see: string;
		source: { label: string; path: string };
	};
	const parts: Part[] = $derived([
		{
			id: 'rules',
			name: 'Core rules',
			live: true,
			does: 'The shared workflow rules (risk tiers, gates, review, git, security) are written once in the registry, with a shorter cloud variant for threads. Install renders that variant into ~/.claude/rules/skill-forge.md; a Project\'s own rules go beside it in project.md.',
			runs: 'Installed at each environment build, and updated at a thread start when main has moved.',
			see: 'The agent follows them as its own instructions. Change them in the registry through a pull request; a rules change from a refresh may apply only from the next thread.',
			source: { label: 'inventory/agents', path: 'inventory/agents' }
		},
		{
			id: 'installer',
			name: 'Setup installer',
			live: true,
			does: 'The environment\'s setup script downloads skf-cloud.mjs at main\'s commit and runs install. It installs the rules, subagents and skills the environment declares, plus every skill a cloned repo declares in its skill-forge.json, and writes only files that match their SHA-256 in the registry lock. It records what it wrote, and the commit, in ~/.claude/skill-forge/state.json.',
			runs: 'When the environment\'s snapshot is built: after the setup script is saved, and about weekly. Every new thread starts from that snapshot.',
			see: 'A log in ~/skf-setup.log. A failure never stops threads from starting; setup shows as failed only when nothing could be installed.',
			source: { label: 'README: Claude Project threads', path: 'README.md' }
		},
		{
			id: 'refresh',
			name: 'Thread-start refresh hook',
			live: true,
			does: 'A start-up hook the installer writes to ~/.claude/settings.json. It reads main\'s current commit with git ls-remote and compares it with the one in state.json. The same commit: it does nothing. A new one: it downloads skf-cloud.mjs at that commit and runs install --refresh, which replaces each file nobody edited and keeps an edited skill whole.',
			runs: 'At the start of every new thread, within 30 seconds. One refresh runs at a time.',
			see: 'The agent gets a short skills line in its context and tells you in its first reply only what needs you: a skill not updated, one declared but not installed, or a failed refresh, in which case the thread runs on the snapshot. Skills reload at once.',
			source: { label: 'docs/THREAD-REFRESH.md', path: 'docs/THREAD-REFRESH.md' }
		},
		{
			id: 'doctor',
			name: 'Doctor',
			live: true,
			does: 'skf-cloud.mjs doctor checks the install and every cloned repo: declared skills that are missing or out of range, a missing refresh hook, repo instructions a thread cannot follow and, when given the setup script, the script itself. Each finding names who fixes it: the owner, a pull request, or the thread.',
			runs: 'Only when asked, and it changes nothing. The claude-project-steward skill runs it when you ask a thread to check the Project\'s setup.',
			see: 'A report of issues and notes, as text or JSON, ending with what it does not cover: other machines and environments.',
			source: { label: 'README: doctor', path: 'README.md' }
		},
		{
			id: 'usage',
			name: 'Usage push',
			live: data.consoleLive,
			does: data.consoleLive
				? 'Hooks send metadata of the thread\'s turns and skill loads (model, token counts, which skill at which version) to Skill Forge Cloud, and the install state after setup and each refresh. Prompts, responses, tool text and file paths are never sent.'
				: 'Hooks will send metadata of a thread\'s turns and skill loads (model, token counts, which skill at which version) to Skill Forge Cloud. Prompts, responses, tool text and file paths are never sent.',
			runs: data.consoleLive
				? 'After each turn and at the end of a session, in Project threads, once the environment has an ingest token from Skill Forge Cloud. Off without one.'
				: 'After each turn, in Project threads, once Skill Forge Cloud accepts sign-ins.',
			see: data.consoleLive
				? 'Nothing in the thread: the push runs in the background. In Skill Forge Cloud, which skills your agents load and how versions compare in real use.'
				: 'Nothing in the thread; the numbers appear in Skill Forge Cloud.',
			source: { label: 'docs/CLOUD-USAGE.md', path: 'docs/CLOUD-USAGE.md' }
		}
	]);
</script>

<Head
	title="The harness · Skill Forge"
	description="How Skill Forge puts rules and skills into every Claude cloud thread: the setup installer, the thread-start refresh hook, doctor and the usage push."
	path="/harness"
/>

<section class="intro">
	<p class="eyebrow">The harness</p>
	<h1>How rules and skills reach every Claude cloud thread</h1>
	<p class="lead">
		Skills are what your agent reads. The harness is everything around them: it installs your rules and skills
		into a Claude cloud environment, moves each new thread to the latest release, checks the setup and reports
		what was used. Nobody copies files by hand, and an edit made inside a thread is never overwritten.
	</p>
	<p class="muted">
		It covers Claude Project threads and cloud sessions that run on a configured environment. On your own machine,
		<a href="/#install"><code>skf sync</code></a> does this job for each repository.
	</p>
</section>

<section aria-labelledby="flow">
	<header class="section-head">
		<p class="eyebrow">End to end</p>
		<h2 id="flow">From a merge on main to the agent's context</h2>
		<p>
			A release is a commit on the registry's main. The hook compares commits, not version numbers, so one check
			at thread start covers the rules, the subagents and every skill at once.
		</p>
	</header>
	<HarnessDiagram usageLive={data.consoleLive} />
</section>

<section aria-labelledby="parts">
	<header class="section-head">
		<p class="eyebrow">The parts</p>
		<h2 id="parts">What each part does, when it runs, and what you see</h2>
	</header>
	<ol class="parts" role="list">
		{#each parts as part, i (part.id)}
			<li class="panel" id={part.id}>
				<p class="part-head">
					<span class="step-num" aria-hidden="true">{i + 1}</span>
					<span class="status {part.live ? 'live' : 'coming'}">{part.live ? 'Live' : 'Coming'}</span>
				</p>
				<h3>{part.name}</h3>
				<dl>
					<dt>What it does</dt>
					<dd>{part.does}</dd>
					<dt>When it runs</dt>
					<dd>{part.runs}</dd>
					<dt>What you see</dt>
					<dd>{part.see}</dd>
				</dl>
				<p class="source small">Source: <a href={doc(part.source.path)}>{part.source.label}</a></p>
			</li>
		{/each}
	</ol>
</section>

<section aria-labelledby="limits">
	<header class="section-head">
		<p class="eyebrow">Limits</p>
		<h2 id="limits">What the harness does not do</h2>
	</header>
	<ul class="limits" role="list">
		<li>
			It never adds a skill nobody declared. A new skill comes from a repo's <code>skill-forge.json</code>, the setup
			script, or a request you make in the thread.
		</li>
		<li>
			When main has not moved, the refresh does nothing, even if a repo declared a new skill after the snapshot was
			built. <code>install --top-up</code> adds it in the thread.
		</li>
		<li>
			The hook's own text is written at setup, so a change to it reaches a Project only when its snapshot is rebuilt.
			Changes to the rules and skills do not need that.
		</li>
		<li>It runs no skill code: it copies files and checks their hashes.</li>
	</ul>
</section>

<style>
	.intro {
		max-width: 48rem;
		margin-bottom: var(--space-7);
	}

	.intro h1 {
		margin: 0 0 var(--space-3);
	}

	.lead {
		font-size: var(--fs-lg);
		margin: 0 0 var(--space-3);
	}

	section + section {
		margin-top: var(--space-7);
	}

	.parts {
		list-style: none;
		padding: 0;
		margin: 0;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--space-4);
	}

	.parts li {
		padding: var(--space-5);
		scroll-margin-top: var(--space-5);
	}

	.part-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin: 0;
	}

	.step-num {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 28px; /* off-scale: step badge */
		height: 28px;
		border-radius: var(--r-pill);
		background: var(--accent-wash);
		color: var(--accent-ink);
		font-weight: var(--fw-bold);
		font-size: var(--fs-sm);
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

	.parts h3 {
		margin: var(--space-3) 0 var(--space-2);
	}

	dl {
		margin: 0;
	}

	dt {
		margin-top: var(--space-3);
		font-size: var(--fs-sm);
		font-weight: var(--fw-bold);
		color: var(--ink);
	}

	dd {
		margin: var(--space-1) 0 0;
		color: var(--ink-2);
	}

	.source {
		margin: var(--space-4) 0 0;
	}

	.small {
		font-size: var(--fs-sm);
	}

	.limits {
		max-width: 48rem;
		margin: 0;
		padding-left: var(--space-5);
		display: grid;
		gap: var(--space-2);
	}

	@media (max-width: 760px) {
		.parts {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
