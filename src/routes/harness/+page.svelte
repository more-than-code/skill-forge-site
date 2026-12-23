<script lang="ts">
	import Head from '$lib/Head.svelte';
	import HarnessDiagram from '$lib/harness/HarnessDiagram.svelte';
	import { REPO_URL } from '$lib/links';

	let { data } = $props();

	// Each claim here traces to skill-forge main: docs/HARNESS.md (the parts by job), bin/skf-cloud.mjs,
	// docs/THREAD-REFRESH.md, docs/THREAD-SKILLS-LINE.md, docs/THREAD-WORK-GATE.md, docs/CLOUD-USAGE.md and the
	// claude-project-steward and skill-forge-import skills. Usage push needs a token from the console, so it is
	// Coming until CONSOLE_LIVE=1, like Evaluate on the home page.
	const doc = (path: string) => `${REPO_URL}/blob/main/${path}`;
	type Part = {
		id: string;
		name: string;
		live: boolean;
		solves: string;
		runs: string;
		auto: string;
		asks: string;
		source: { label: string; path: string };
	};
	type Job = { id: string; name: string; lead: string; parts: Part[] };
	const jobs: Job[] = $derived([
		{
			id: 'remediate',
			name: 'Install and keep current',
			lead: 'Put the rules and skills into the environment, and move every new thread to the latest release.',
			parts: [
				{
					id: 'installer',
					name: 'Setup installer',
					live: true,
					solves: 'A fresh cloud environment has no rules, subagents or skills, and copying them by hand drifts.',
					runs: "When the environment's snapshot is built: after the setup script is saved, and about weekly. Every new thread starts from that snapshot.",
					auto: "Downloads skf-cloud.mjs at main's commit and installs the cloud rules, the subagents, the steward and every skill a cloned repo declares in skill-forge.json, each file checked against its SHA-256 in the registry lock. It records what it wrote in state.json and writes the hooks below.",
					asks: 'The setup script is yours: a thread proposes a change on an approval card. It never adds a skill nobody declared, and a partial failure never stops threads from starting.',
					source: { label: 'README: Claude Project threads', path: 'README.md' }
				},
				{
					id: 'refresh',
					name: 'Thread-start refresh hook',
					live: true,
					solves: 'The snapshot can be days behind main, so threads ran old rules and skills and nobody noticed.',
					runs: 'At the start of every new thread, within 30 seconds. One refresh runs at a time.',
					auto: "Compares main's commit with the one in state.json. The same: it stops. New: it runs main's script, which replaces each file nobody edited, keeps an edited skill whole and installs a skill a repo newly declares. It then gives the agent a short skills line, and the agent tells you only what needs you.",
					asks: 'Nothing. Only a change to the hook\'s own text waits for a snapshot rebuild. It never removes or suggests a skill.',
					source: { label: 'docs/THREAD-REFRESH.md', path: 'docs/THREAD-REFRESH.md' }
				}
			]
		},
		{
			id: 'detect',
			name: 'Find what is wrong',
			lead: 'Check the install, the repos and the Project text, and say who fixes each finding.',
			parts: [
				{
					id: 'doctor',
					name: 'Doctor',
					live: true,
					solves: 'Setup problems hide across layers: the install, every cloned repo, the Project instructions and the setup script.',
					runs: 'Only when asked, usually by the steward. It changes nothing.',
					auto: 'Reports declared skills that are missing, out of range, retired or edited, a failed setup or refresh, missing hooks, repo instructions a thread cannot follow, usage that is not reaching the cloud and changes made without a work item. Each finding names who fixes it: you, a pull request, or the thread.',
					asks: 'Nothing: it only reports, and says what it does not cover (other machines and environments).',
					source: { label: 'README: doctor', path: 'README.md' }
				},
				{
					id: 'steward',
					name: 'Steward check',
					live: true,
					solves: 'Doctor checks text mechanically. It cannot judge meaning, and three layers are not on disk: the Project instructions, the setup script and the thread\'s own tools.',
					runs: 'When you ask a thread to check the Project\'s setup, or a thread finds rules or skills missing or loaded twice.',
					auto: 'Runs doctor on all of it, then judges what doctor cannot: Project instructions or project memory that repeat, clash with or lag behind the shared rules, a Coordinator block that drifted, repo rules that clash with the Project. It installs a skill a repo declared since the build, and opens pull requests for repo fixes.',
					asks: 'Project instructions (it drafts, you paste), the setup script (approval card), memory changes and every merge.',
					source: { label: 'claude-project-steward', path: 'inventory/skills/claude-project-steward/SKILL.md' }
				}
			]
		},
		{
			id: 'recommend',
			name: 'Suggest skills',
			lead: 'Notice when a task has no skill, and find one that fits, without installing anything you did not ask for.',
			parts: [
				{
					id: 'task-check',
					name: 'No-match question and task check',
					live: true,
					solves: 'A thread doing work outside its repos (competitor research, a deck) started on general knowledge when a skill for it existed.',
					runs: 'When no installed skill covers a task: the thread, or the coordinator before it starts one, asks you once whether to check the catalog.',
					auto: 'Matches the task to skills: installed ones to load now, catalog skills to suggest with a confidence, and needs the catalog does not cover. Per repo, the gap report lists skills to add or drop, with evidence.',
					asks: 'Every install and every change to a repo\'s declared skills.',
					source: { label: 'docs/NO-MATCH-SKILL-PROMPT.md', path: 'docs/NO-MATCH-SKILL-PROMPT.md' }
				},
				{
					id: 'import',
					name: 'Import and session install',
					live: true,
					solves: 'A needed skill is not in the registry, or is needed for one task only.',
					runs: 'When you ask for a skill or say yes to a suggestion, or the note that starts a thread names one for its task.',
					auto: 'Searches the registry\'s trusted sources only, never the open web. A session install puts one catalog skill into this thread alone, declared nowhere.',
					asks: 'What to import (with its source, commit and licence), and any session install: asking is the prompt.',
					source: { label: 'skill-forge-import', path: 'inventory/skills/skill-forge-import/SKILL.md' }
				}
			]
		},
		{
			id: 'enforce',
			name: 'Hold the agent to the workflow',
			lead: 'Written rules for every thread, a short block for the coordinator, and a hook for what must not be forgotten.',
			parts: [
				{
					id: 'rules',
					name: 'Core rules',
					live: true,
					solves: 'Without written rules an agent picks its own process: no risk tiers, no gates, no review, unsafe git.',
					runs: 'Loaded by every thread at start, as its own instructions, from ~/.claude/rules/skill-forge.md.',
					auto: 'Written once in the registry, with a shorter cloud variant for threads, and installed and refreshed like the skills.',
					asks: 'Changes go through a pull request to the registry. A rules change from a refresh may apply only from the next thread.',
					source: { label: 'inventory/agents', path: 'inventory/agents' }
				},
				{
					id: 'coordinator',
					name: 'Coordinator block',
					live: true,
					solves: 'A Project\'s coordinator starts threads and picks their model, but does not load the workflow rules.',
					runs: 'Read by the coordinator from the end of the Project instructions.',
					auto: 'The steward owns its wording and numbers it, and flags a copy that is missing, old or edited: ask once about a skill before an unusual task, find or file the work item before a fix or feature, and the model rule.',
					asks: 'You paste it. Nothing else in the Project instructions repeats the shared rules.',
					source: { label: 'claude-project-steward', path: 'inventory/skills/claude-project-steward/SKILL.md' }
				},
				{
					id: 'work-gate',
					name: 'Work gate',
					live: true,
					solves: '"Every fix or feature starts from a work item" was an instruction agents forgot.',
					runs: 'Before an edit inside a repo, a commit, push, merge, tag or pull request. Off until the environment turns it on, first as warn, then block.',
					auto: 'Without a claimed Defect Drainer item it warns the agent (warn) or stops the change (block). Reads and research are never gated, and any hook error lets the call through.',
					asks: 'Turning it on. A waiver for one session is logged and said in the reply.',
					source: { label: 'docs/THREAD-WORK-GATE.md', path: 'docs/THREAD-WORK-GATE.md' }
				}
			]
		},
		{
			id: 'record',
			name: 'Record what was used',
			lead: 'Metadata only, so the steward and Skill Forge Cloud can see which skills earn their place.',
			parts: [
				{
					id: 'usage',
					name: 'Usage push',
					live: data.consoleLive,
					solves: 'Nobody could see which skills threads load, at which version, or what a new version did in real use.',
					runs: data.consoleLive
						? 'After each turn and at the end of a session, once the environment has an ingest token from Skill Forge Cloud. Off without one.'
						: 'After each turn, in Project threads, once Skill Forge Cloud accepts sign-ins.',
					auto: data.consoleLive
						? 'Sends turn and skill-load metadata (model, token counts, which skill at which version) and the install state after setup and each refresh. Prompts, responses, tool text and file paths are never sent.'
						: 'Will send turn and skill-load metadata (model, token counts, which skill at which version). Prompts, responses, tool text and file paths are never sent.',
					asks: 'The ingest token: you paste it into the environment\'s settings, never into a chat.',
					source: { label: 'docs/CLOUD-USAGE.md', path: 'docs/CLOUD-USAGE.md' }
				}
			]
		}
	]);
	const offsets = $derived(jobs.map((_, j) => jobs.slice(0, j).reduce((n, job) => n + job.parts.length, 0)));
</script>

<Head
	title="The harness · Skill Forge Cloud"
	description="How Skill Forge installs, checks, suggests, enforces and records rules and skills in every Claude cloud thread, and what each part changes on its own."
	path="/harness"
/>

<section class="intro">
	<p class="eyebrow">The harness</p>
	<h1>How rules and skills reach every Claude cloud thread</h1>
	<p class="lead">
		Skills are what your agent reads. The harness is everything around them: it installs your rules and skills
		into a Claude cloud environment, moves each new thread to the latest release, finds what is wrong, suggests
		skills, holds the agent to the workflow and records what was used. Nobody copies files by hand, and an edit
		made inside a thread is never overwritten.
	</p>
	<p class="muted">
		It covers Claude Project threads and cloud sessions that run on a configured environment. On your own machine,
		<a href="/docs#install"><code>skf sync</code></a> does this job for each repository.
	</p>
</section>

<section aria-labelledby="principle">
	<header class="section-head">
		<p class="eyebrow">The principle</p>
		<h2 id="principle">One source of truth</h2>
	</header>
	<ul class="limits" role="list">
		<li>Shared rules, skills and subagents live only in the registry, and every thread gets them from its main.</li>
		<li>
			A Project's own instructions hold only what is specific to that Project, plus one short block the steward owns for
			the coordinator.
		</li>
		<li>Each repository's instructions hold only that repository's facts, and it declares its skills instead of copying them.</li>
		<li>A line that repeats or contradicts the registry is drift, and the steward reports it.</li>
	</ul>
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
		<p class="eyebrow">The parts, by job</p>
		<h2 id="parts">What each part solves, and what it changes on its own</h2>
		<p>Hooks do mechanical jobs only. Anything that adds a skill or changes what you own waits for your yes.</p>
	</header>
	{#each jobs as job, j (job.id)}
		<section class="job" aria-labelledby="job-{job.id}">
			<h3 id="job-{job.id}">{job.name}</h3>
			<p class="muted job-lead">{job.lead}</p>
			<ol class="parts" role="list" start={offsets[j] + 1}>
				{#each job.parts as part, i (part.id)}
					<li class="panel" id={part.id}>
						<p class="part-head">
							<span class="step-num" aria-hidden="true">{offsets[j] + i + 1}</span>
							<span class="status {part.live ? 'live' : 'coming'}">{part.live ? 'Live' : 'Coming'}</span>
						</p>
						<h4>{part.name}</h4>
						<dl>
							<dt>What it solves</dt>
							<dd>{part.solves}</dd>
							<dt>When it runs</dt>
							<dd>{part.runs}</dd>
							<dt>What it does on its own</dt>
							<dd>{part.auto}</dd>
							<dt>What waits for you</dt>
							<dd>{part.asks}</dd>
						</dl>
						<p class="source small">Source: <a href={doc(part.source.path)}>{part.source.label}</a></p>
					</li>
				{/each}
			</ol>
		</section>
	{/each}
</section>

<section aria-labelledby="limits">
	<header class="section-head">
		<p class="eyebrow">Limits</p>
		<h2 id="limits">What the harness cannot do, and how it works around it</h2>
	</header>
	<ul class="limits" role="list">
		<li>
			A hook cannot ask you anything or pause a thread, and its own notice never shows in a Project thread. So hooks
			tell the agent, and the agent tells you in its first reply.
		</li>
		<li>
			A repository's own hooks never run in a thread, so everything a thread must run is a user-level hook the setup
			script writes.
		</li>
		<li>The coordinator does not load the shared rules, which is why the Project instructions carry its block.</li>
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
		<li>Checks cover the environment they run in. Other environments and your own machine rely on their own hooks.</li>
		<li>It runs no skill code: it copies files and checks their hashes.</li>
	</ul>
	<p class="small">
		The full write-up, part by part: <a href={doc('docs/HARNESS.md')}>docs/HARNESS.md</a>.
	</p>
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

	section + section:not(.job) {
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

	.parts h4 {
		margin: var(--space-3) 0 var(--space-2);
	}

	.job + .job {
		margin-top: var(--space-6);
	}

	.job h3 {
		margin: 0 0 var(--space-1);
	}

	.job-lead {
		margin: 0 0 var(--space-4);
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
