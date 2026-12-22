import { error } from '@sveltejs/kit';
import { catalog, findSkill, requiresOf, skillRawUrl, skillSource } from '$lib/catalog';
import { SITE_URL, keepCommands, skillFolder, tryOncePrompt } from '$lib/links';
import type { EntryGenerator, RequestHandler } from './$types';

export const prerender = true;

export const entries: EntryGenerator = () => catalog.skills.map((skill) => ({ name: skill.name }));

// One skill's guide for agents: what "Try it once" on the skill page points at. It names the version and the
// snapshot's commit, and links every file at that commit, so the agent reads exactly what the page shows.
export const GET: RequestHandler = ({ params }) => {
	const skill = findSkill(params.name);
	if (!skill) error(404, 'Not found');
	const { repo, commit } = skillSource(skill);
	const requires = requiresOf(skill);
	const files = skill.files.map((file) => `- ${file}: ${skillRawUrl(skill, file)}`).join('\n');
	const by = skill.origin.official ? '' : `\n- By ${skill.origin.author}, licence ${skill.origin.license}: a third-party skill, read unmodified from its author's repository`;
	const body = `# ${skill.name} ${skill.version} (Skill Forge)

> ${skill.description}

- Skill page: ${SITE_URL}/skills/${skill.name}
- Version ${skill.version}, at commit ${commit} of ${repo}${by}${requires ? `\n- Requires: ${requires} (the skill does not work without it)` : ''}

If a person pasted "${tryOncePrompt(skill.name)}", use the skill for their current task only:

1. Read SKILL.md below and apply the parts that fit this task. Read another file listed here when SKILL.md
   points to it.
2. Change nothing in their repository to install it: no skill-forge.json entry, no copy in a skills folder of
   the repo, no lockfile.
3. Reading the files is enough. Optionally, in a Claude cloud session or Claude Project thread, you may copy them
   into ~/.claude/skills/${skillFolder(skill.name)}/ so it loads as a skill for this session only (that folder is outside the
   repo and goes with the session); leave that folder alone if it already exists.
4. When the task is done, tell them how to keep it (below) if they want it again.

## Files

${files}

## Keep it in the repo

To pin the skill so every agent and teammate gets the same copy, run in the repository (Node 18 or later):

\`\`\`
${keepCommands(skill.name).join('\n')}
\`\`\`

\`skf project init\` writes skill-forge.json (skip it if the repo has one), \`skf project add\` declares
the skill there at a caret range of its latest version (such as "${skill.name}": "^${skill.version}"), and \`skf sync\` copies the files into .agents/skills (Claude Code reads
them through .claude/skills) and writes skill-forge.lock.json with their SHA-256 hashes. Commit all of them.

Setting up Skill Forge with more skills: ${SITE_URL}/llms.txt
`;
	return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
