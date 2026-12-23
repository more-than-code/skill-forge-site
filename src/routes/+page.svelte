<script lang="ts">
	import Head from '$lib/Head.svelte';
	import { catalog, findSkill, snapshotDate, tagCounts } from '$lib/catalog';
	import { AGENT_PROMPT, INSTALL_COMMAND, MCP_URL, REPO_URL, SIGN_IN_URL, keepCommands, sourceUrl } from '$lib/links';
	import HeroVideo from '$lib/home/HeroVideo.svelte';
	import ReviewDiagram from '$lib/home/ReviewDiagram.svelte';
	import LockDiagram from '$lib/home/LockDiagram.svelte';
	import AgentsDiagram from '$lib/home/AgentsDiagram.svelte';
	import ArchitectureDiagram from '$lib/home/ArchitectureDiagram.svelte';

	let { data } = $props();
	const tags = tagCounts();
	const shortCommit = catalog.source.commit.slice(0, 7);
	// The example pins two skills at their snapshot versions, so it never goes stale.
	const pinned = ['coding-discipline', 'security-baseline']
		.map(findSkill)
		.filter((skill) => skill !== undefined);
	const example = pinned.map((skill) => `      "${skill.name}": "^${skill.version}"`).join(',\n');
	const syncOutput = pinned.map((skill) => `  ${skill.name}@${skill.version} -> .agents/skills`).join('\n');
	const stats = [
		{ value: catalog.counts.skills, label: 'public skills' },
		{ value: tags.length, label: 'tags' },
		{ value: catalog.counts.subagentSets, label: 'subagent sets' },
		{ value: catalog.counts.instructionVariants, label: 'instruction variants' }
	];
	const baseline = findSkill('security-baseline');
	// The forge loop. Each stage is live or coming, marked on its card: say only what ships. Evaluate needs
	// the console, so it is live only once the console accepts sign-ins.
	const statusLabel = { live: 'Live', coming: 'Coming' } as const;
	const loop: { name: string; status: 'live' | 'coming'; text: string }[] = $derived([
		{
			name: 'Bring',
			status: 'live',
			text: 'Start from how you already work. Write the skills your team uses to review, test, ship and operate, as plain SKILL.md files in a git registry you own.'
		},
		{
			name: 'Use',
			status: 'live',
			text: 'Pin them in each repo, for Claude Code, Codex, Copilot CLI and Grok. skf sync vendors exact, hash-locked copies, and Claude cloud sessions install the same ones at start-up.'
		},
		{
			name: 'Evaluate',
			status: data.consoleLive ? 'live' : 'coming',
			text: data.consoleLive
				? 'Compare two set-ups on the same real task: with and without a skill, two models or two tech stacks. Skill Forge Cloud shows which one passes, what it cost and how long it took, and which skills your agents load.'
				: 'Skill Forge Cloud will compare set-ups on the same real task, with and without a skill.'
		},
		{
			name: 'Evolve',
			status: 'live',
			text: 'Revise the skill as it meets real work and ship a new version through a reviewed pull request. Repos on a version range pick it up on their next sync.'
		},
		{
			name: 'Share',
			status: 'live',
			text: 'Propose what works to the public registry through a pull request. Once merged, others install it as it is, or fork it for their own workflow, and the loop starts again for them.'
		}
	]);
	// The closing band's example skill: its commands are the ones its own page shows under "Keep it in your repo".
	const firstSkill = baseline?.name ?? 'security-baseline';
</script>

<Head
	title="Skill Forge Cloud: engineering skills for AI coding agents"
	description="Bring your own skills. Skill Forge is a registry for agent engineering: use your skills in Claude Code, Codex, Copilot CLI and Grok, versioned and locked, then evolve and share them."
	path="/"
/>

<section class="hero" class:with-video={data.consoleLive}>
	<div class="hero-text">
		<p class="eyebrow">Bring your own skills</p>
		<h1>A skill only matters if it works in your workflow.</h1>
		<p class="lead">
			Skill Forge is a registry for agent engineering: the skills, instructions and subagents that shape how
			your coding agents review, test, ship and move work to the cloud. Bring the ones you already rely on,
			run them in Claude Code, Codex, Copilot CLI and Grok, and evolve them version by version.
		</p>
		<div class="actions">
			<a class="button primary" href="/skills">Browse skills</a>
			<a class="button" href="#agents">Set up with your agent</a>
		</div>
	</div>
	{#if data.consoleLive}<HeroVideo />{/if}
</section>

{#if data.consoleLive}
	<section class="watch" aria-labelledby="watch">
		<header class="section-head">
			<p class="eyebrow">Skill Forge Cloud in one minute</p>
			<h2 id="watch">How to find out if a skill is worth it</h2>
			<p>
				Give the same real task to two set-ups, with and without the skill. Skill Forge Cloud shows which one
				passes, what it cost and how long it took, so you keep the skills that earn their place.
			</p>
		</header>
		<!-- All its words are on screen and the sound is music only, so the text below stands in for captions. -->
		<!-- svelte-ignore a11y_media_has_caption -->
		<video controls playsinline preload="none" width="1920" height="1080" poster="/video/pitch.jpg" aria-label="Skill Forge Cloud in one minute" aria-describedby="watch-text">
			<source src="/video/pitch.mp4" type="video/mp4" />
		</video>
		<details class="more">
			<summary>Read what the video says</summary>
			<p id="watch-text">
				Is this skill worth it? Your team keeps adding skills, and nobody knows which ones help. Skill Forge shows
				which skills earn their place: give the same real task to two set-ups, and keep the one that passes for
				less. Skills in your account follow you into every session, needed or not. Copies drift apart between
				projects and tools, and every tool sets up a session its own way. So each project keeps one list of its
				skills, and everyone works from the same checked copies. A skill only matters if it works in your
				workflow. The numbers in the video are illustrative.
			</p>
		</details>
	</section>
{/if}

<section aria-labelledby="loop">
	<header class="section-head">
		<p class="eyebrow">The forge loop</p>
		<h2 id="loop">How a skill goes from your workflow to every repo</h2>
		<p>
			Skill Forge is for growing your own skills from practice: write them, run the same pinned version in
			every repo, {data.consoleLive ? 'check that they help, ' : ''}revise them and share them.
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

<section aria-labelledby="value">
	<header class="section-head">
		<p class="eyebrow">Agent engineering</p>
		<h2 id="value">Skills for how agents do engineering work, not one-off tasks</h2>
		<p>
			Skill Forge is not a catalog of task recipes such as "make a video" or "build a website". It holds the
			rules your coding agents follow on real software, and treats them like the rest of your code.
		</p>
	</header>
	<ul class="points" role="list">
		<li class="panel">
			<ReviewDiagram />
			<p class="illustrative">Illustrative</p>
			<h3>Review a change once</h3>
			<p>Skills live in a git registry. When the registry requires pull requests, a change is reviewed there once and ships as a new version, not as an unreviewed edit in some repo.</p>
		</li>
		<li class="panel">
			<LockDiagram />
			<p class="illustrative">Illustrative</p>
			<h3>Know exactly what your agent read</h3>
			<p>Each repo keeps a lockfile of SHA-256 hashes. <code>skf sync --check</code> fails when a copy is edited or falls behind.</p>
		</li>
		<li class="panel">
			<AgentsDiagram />
			<p class="illustrative">Illustrative</p>
			<h3>One list of skills per project</h3>
			<p>Each project lists the skills it uses and the versions it accepts. One sync puts the same copies in the repo for Claude Code, Codex and Copilot CLI, so everyone on the team works from the same set.</p>
		</li>
	</ul>
</section>

<section aria-labelledby="action">
	<header class="section-head">
		<p class="eyebrow">Use, in four steps</p>
		<h2 id="action">From a published skill to a checked repo</h2>
	</header>
	<ol class="walk" role="list">
		<li>
			<div class="step-text">
				<span class="step-num" aria-hidden="true">1</span>
				<h3>Declare the skills</h3>
				<p>List skills and version ranges in your repo's <code>skill-forge.json</code>.</p>
			</div>
			<div class="mock">
				<p class="mock-bar"><span>acme-app/skill-forge.json</span><span>Illustrative interface</span></p>
				<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
				<pre tabindex="0" aria-label="Code example"><code>{`{
  "schemaVersion": 2,
  "skills": {
    "dependencies": {
${example}
    }
  }
}`}</code></pre>
			</div>
		</li>
		<li>
			<div class="step-text">
				<span class="step-num" aria-hidden="true">2</span>
				<h3>Sync exact copies</h3>
				<p><code>skf sync</code> resolves each range and vendors the files into the repo, where every agent session reads them.</p>
			</div>
			<div class="mock">
				<p class="mock-bar"><span>acme-app</span><span>Illustrative interface</span></p>
				<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
				<pre tabindex="0" aria-label="Code example"><code>{`$ skf sync
${syncOutput}
Wrote skill-forge.lock.json (${pinned.length} registry, 0 local skill(s)).`}</code></pre>
			</div>
		</li>
		<li>
			<div class="step-text">
				<span class="step-num" aria-hidden="true">3</span>
				<h3>Commit the lock</h3>
				<p>The lockfile records each skill's version and hash, so a review shows exactly what changed.</p>
			</div>
			<div class="mock">
				<p class="mock-bar"><span>acme-app/skill-forge.lock.json</span><span>Illustrative interface</span></p>
				<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
				<pre tabindex="0" aria-label="Code example"><code>{`"security-baseline": {
  "version": "${baseline?.version}",
  "integrity": "sha256-…",
  "source": "registry"
}`}</code></pre>
			</div>
		</li>
		<li>
			<div class="step-text">
				<span class="step-num" aria-hidden="true">4</span>
				<h3>Catch drift in CI</h3>
				<p>Someone edits a vendored copy by hand. <code>skf sync --check</code> exits 1 and names it.</p>
			</div>
			<div class="mock">
				<p class="mock-bar"><span>acme-app · CI</span><span>Illustrative interface</span></p>
				<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
				<pre tabindex="0" aria-label="Code example"><code>{`$ skf sync --check
! .agents/skills/security-baseline differs from the resolved skill; run "skf sync".
`}<span class="exit"><span class="exit-mark" aria-hidden="true">●</span> exit 1</span></code></pre>
			</div>
		</li>
	</ol>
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
			<article class="guide panel">
				<h3>Connect Skill Forge Cloud over MCP</h3>
				<p>Let your agent see which skills your sessions load, compare versions in real use, and manage projects as you would in the console.</p>
				<dl class="facts">
					<dt>Server URL</dt>
					<dd><span class="paste">{MCP_URL}</span></dd>
					<dt>Transport</dt>
					<dd>Streamable HTTP</dd>
					<dt>Sign-in</dt>
					<dd>OAuth. You sign in with GitHub on the console's consent page and choose the organization, the projects, and whether to allow changes.</dd>
				</dl>
				<p class="guide-note">Setup commands and the full tool list are in <a href="/llms.txt">the guide</a>.</p>
			</article>
		{/if}
	</div>
</section>

<section aria-labelledby="uses">
	<header class="section-head">
		<p class="eyebrow">Use cases</p>
		<h2 id="uses">What you can do with it</h2>
	</header>
	<ul class="cases" role="list">
		<li class="panel">
			<h3>One security baseline everywhere</h3>
			<p>Pin <code>security-baseline</code> in every repo; an update reaches each of them on its next sync.</p>
		</li>
		<li class="panel">
			<h3>Start every Claude cloud session ready to work</h3>
			<p>A new cloud session knows nothing about the skills on your laptop. Set it up once, and each new Claude cloud session or Project thread starts with the skills your repos list, every file checked.</p>
		</li>
		<li class="panel">
			<h3>Instructions per project</h3>
			<p>An instruction variant renders the shared rules plus project specifics into that repo's <code>AGENTS.md</code> or <code>CLAUDE.md</code>.</p>
		</li>
		<li class="panel">
			<h3>Share a skill and improve it in the open</h3>
			<p>
				Open a pull request to the public <a href="https://github.com/more-than-code/skill-forge">skill-forge</a>
				repository; once it is merged, anyone can install your skill. To adapt someone else's skill, fork
				the repository or copy the skill into your own registry and change it there.
			</p>
			{#if data.consoleLive}
				<p class="small"><strong>Coming:</strong> evaluations on each skill pull request.</p>
			{:else}
				<p class="small"><strong>Coming:</strong> evaluations on each skill pull request, and feedback from real use.</p>
			{/if}
		</li>
	</ul>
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

<section aria-labelledby="parts">
	<header class="section-head">
		<p class="eyebrow">How it is built</p>
		<h2 id="parts">A git registry, a CLI, and the files your agents already read</h2>
	</header>
	<ArchitectureDiagram />
	<p class="harness-link">
		In Claude cloud threads, a setup installer and a thread-start hook keep every thread on the latest rules and
		skills. <a href="/harness">See how the harness works</a>.
	</p>
	<ul class="stats" role="list">
		{#each stats as stat (stat.label)}
			<li class="panel"><strong>{stat.value}</strong><span>{stat.label}</span></li>
		{/each}
	</ul>
	<p class="muted small">
		Public catalog: registry {catalog.registryVersion}, as of {snapshotDate()} (commit
		<a href={sourceUrl(catalog.source.commit, '')}><code>{shortCommit}</code></a>).
	</p>
</section>

<section aria-labelledby="compare">
	<header class="section-head">
		<p class="eyebrow">Where it fits</p>
		<h2 id="compare">How it compares with other skill tools</h2>
		<p>
			The tools below also install skills, and several can pin them or install from your own git repository.
			What Skill Forge adds is one registry for skills, agent instructions and subagents together, a lockfile
			of hashes in every repo, and <code>skf sync --check</code> to catch a stale copy in CI, for Claude Code,
			Codex, Copilot CLI and Grok. They work side by side: Skill Forge installs into the folders each
			tool already reads, such as <code>.claude/skills</code>. If your team only uses Claude Code and
			installs others' skills, its plugin marketplaces may be all you need. Skillry is further away still: a
			catalog of ready-made skills for creative output such as images, video and slides.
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
				<td data-label="Skill Forge">Claude Code, Codex, Copilot CLI and Grok.</td>
				<td data-label="Claude Code plugins">Claude Code; the same plugin format also installs on claude.ai and in Cowork, and the Agent SDK can load plugins.</td>
				<td data-label="skills CLI (skills.sh)">Claude Code, Codex, Cursor, OpenCode and many more.</td>
				<td data-label="OpenSkills">Claude Code, Cursor, Windsurf, Aider, Codex and any agent that reads <code>AGENTS.md</code>.</td>
				<td data-label="Skillry">Claude Code, Codex, Cursor, GitHub Copilot, Gemini CLI, OpenCode and more.</td>
			</tr>
			<tr>
				<th scope="row">How do I spot a stale copy?</th>
				<td data-label="Skill Forge"><code>skf sync --check</code> fails, so CI can catch it.</td>
				<td data-label="Claude Code plugins"><code>claude plugin update</code>; official marketplaces update on their own.</td>
				<td data-label="skills CLI (skills.sh)"><code>npx skills check</code> lists available updates.</td>
				<td data-label="OpenSkills"><code>openskills update</code> refreshes installed skills.</td>
				<td data-label="Skillry">None described in its docs.</td>
			</tr>
		</tbody>
	</table>
	<details class="more">
		<summary>Three more questions: pinning, checking a release, licence</summary>
		<table class="compare wide">
			<thead>
				<tr><th scope="col">Question</th><th scope="col">Skill Forge</th><th scope="col">Claude Code plugins</th><th scope="col">skills CLI (skills.sh)</th><th scope="col">OpenSkills</th><th scope="col">Skillry</th></tr>
			</thead>
			<tbody>
				<tr>
					<th scope="row">How is a version pinned?</th>
					<td data-label="Skill Forge">A version range in the manifest, an exact sha256 hash in the lock.</td>
					<td data-label="Claude Code plugins">A marketplace can be pinned to a branch or tag; each plugin carries a version.</td>
					<td data-label="skills CLI (skills.sh)">A lockfile records a hash per skill, and the commit for skills from git.</td>
					<td data-label="OpenSkills">Skills install into the project, where they can be versioned with it.</td>
					<td data-label="Skillry">Its CLI installs a chosen skill version.</td>
				</tr>
				<tr>
					<th scope="row">Can I check the whole registry before a release?</th>
					<td data-label="Skill Forge">Yes: <code>skf validate</code> fails on a stale lock or bad metadata.</td>
					<td data-label="Claude Code plugins">Per plugin: <code>claude plugin validate</code> checks its manifest and paths.</td>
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

<section class="band panel" aria-labelledby="install">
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
	<p class="band-actions">
		<a class="button primary" href="/skills">Browse all {catalog.counts.skills} skills</a>
		<a class="button" href={REPO_URL}>Read the docs on GitHub</a>
	</p>
</section>

<style>
	section {
		margin-bottom: var(--space-8);
	}

	.hero {
		padding-top: var(--space-5);
	}

	.hero.with-video {
		display: grid;
		grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
		gap: var(--space-6);
		align-items: center;
	}

	.watch video {
		display: block;
		width: 100%;
		height: auto;
		border-radius: var(--r-lg);
		box-shadow: var(--edge);
	}

	.watch .more p {
		max-width: 48rem;
		color: var(--ink-2);
	}

	/* Display size only in the hero, smaller on phones. */
	.hero h1 {
		font-size: clamp(var(--fs-3xl), 4.6vw, var(--fs-5xl));
		margin: 0 0 var(--space-4);
		max-width: 18ch;
	}

	.lead {
		font-size: var(--fs-lg);
		color: var(--ink-2);
		max-width: 52ch;
		margin: 0;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-5);
		margin-top: var(--space-5);
	}

	/* The second-ranked path (after browsing skills): a highlighted section the hero links to. */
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
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr));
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

	.points,
	.cases {
		list-style: none;
		padding: 0;
		margin: 0;
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr));
		gap: var(--space-4);
	}

	.points li,
	.cases li {
		padding: var(--space-5);
	}

	.points h3,
	.cases h3 {
		margin: var(--space-4) 0 var(--space-2);
	}

	.cases h3 {
		margin-top: 0;
	}

	.points p,
	.cases p {
		margin: 0;
		color: var(--ink-2);
	}

	.walk {
		list-style: none;
		padding: 0;
		margin: 0;
		display: grid;
		gap: var(--space-5);
	}

	.walk li {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr);
		gap: var(--space-5);
		align-items: start;
	}

	.walk li > *,
	.install-steps li {
		min-width: 0;
	}

	.step-text h3 {
		margin: var(--space-2) 0 var(--space-1);
	}

	.step-text p {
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

	.exit {
		font-weight: var(--fw-bold);
	}

	.exit-mark {
		color: var(--critical);
	}

	.illustrative {
		margin: var(--space-2) 0 0;
		color: var(--ink-2);
		font-size: var(--fs-xs);
	}

	.harness-link {
		max-width: 48rem;
		margin: var(--space-4) 0;
	}

	.stats {
		list-style: none;
		padding: 0;
		margin: var(--space-4) 0 var(--space-3);
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
		gap: var(--space-3);
	}

	.stats li {
		padding: var(--space-4);
		display: flex;
		flex-direction: column;
	}

	.stats strong {
		font-size: var(--fs-3xl);
		line-height: var(--lh-tight);
	}

	.stats span {
		color: var(--ink-2);
	}

	.small {
		font-size: var(--fs-sm);
	}

	.band {
		padding: var(--space-6);
		background: var(--accent-wash);
	}

	.band h2 {
		margin-top: 0;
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

		.hero.with-video,
		.walk li {
			grid-template-columns: minmax(0, 1fr);
		}

		.agents {
			padding: var(--space-4);
		}

		.facts {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
