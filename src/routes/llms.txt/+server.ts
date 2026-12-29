import { catalog, findSkill } from '$lib/catalog';
import { CONSOLE_LIVE } from '$lib/flags.js';
import { ACCESS_URL, AGENT_PROMPT, INSTALL_COMMAND, MCP_URL, REPO_URL, SIGN_IN_URL, SITE_URL, skillGuideUrl } from '$lib/links';

export const prerender = true;

// The guide for AI agents: the home page's claims, in plain text, plus the setup steps. The MCP part
// is gated by CONSOLE_LIVE like the rest of Skill Forge Cloud. Keep it in step with the home page.
export function GET() {
	const skills = catalog.skills
		.map((skill) => `- [${skill.name}](${SITE_URL}/skills/${skill.name}) ${skill.version}: ${skill.description}`)
		.join('\n');
	const pinned = ['coding-discipline', 'security-baseline']
		.map(findSkill)
		.filter((skill) => skill !== undefined)
		.map((skill) => `      "${skill.name}": "^${skill.version}"`)
		.join(',\n');
	const mcp = CONSOLE_LIVE
		? `
## Connect over MCP (Skill Forge Cloud)

Skill Forge Cloud records which skills your agent sessions load, at which versions, and in which
projects and repositories. It also compares set-ups (skills, models or tech stacks) on one real task:
which one passes, what it cost and how long it took. Usage and comparisons read Claude Project threads
today (how to: ${SITE_URL}/docs#test-a-skill). Its MCP server lets an agent read that, find the
skills that fit a task, and do what the person could do in the console.

Access is by invitation for now: only invited GitHub accounts can sign in. To request an invitation,
the person fills in the form at ${ACCESS_URL}
with their GitHub username and email address.

- Server URL: ${MCP_URL}
- Transport: Streamable HTTP.
- Sign-in: OAuth 2.1. The client opens the console's consent page, where the person signs in with
  GitHub and chooses the organization, which projects the connection covers (all or some), and
  whether to allow changes. Reading is always allowed; changes only when the person ticks it.
- The connection acts as that person, with their console role, in one organization. To work in
  another organization, reconnect and pick it.
- Example, Claude Code: \`claude mcp add --transport http skill-forge ${MCP_URL}\`
- Call \`whats_new\` first: it names the organization, the role, the scopes and the tools.

Tools by job. The server's own tool list is the current one; tools that change something need changes
allowed and the person's role.

- Find skills: suggest_skills, list_skills, get_skill, list_catalog_skills.
- See use: skill_usage, skill_versions, compare_skill_versions, project_repos_usage, get_repo,
  skill_check.
- Compare set-ups on one task (evaluations): list_evaluations, get_evaluation, create_evaluation,
  update_evaluation, delete_evaluation. A session takes part with join_evaluation,
  finish_evaluation_side, get_evaluation_tests, save_evaluation_tests, submit_evaluation_verdict and
  leave_evaluation.
- Projects: list_projects, get_project, create_project, update_project, delete_project, move_project,
  update_project_repos, link_repo, dismiss_repo, restore_repo, update_project_skills, list_rules,
  update_project_rules.
- Environments and tokens: list_environments, create_environment, place_environment,
  rename_environment, delete_environment, list_tokens, request_token, set_token_skills, revoke_token,
  delete_token.
- An organization's private skills: list_org_skills, get_org_skill, propose_org_skill,
  review_org_skill, retire_org_skill, delete_org_skill.
- Suggest a third-party skill for the public catalog: propose_catalog_skill.
- Organizations and people: list_orgs, create_org, rename_org, list_members, invite_member,
  list_invites, accept_invite, revoke_invite, update_member_role, remove_member, add_project_member,
  remove_project_member.

Limits:
- No token is ever created over MCP: request_token returns a console link where the person creates
  it and pastes it into their environment's settings, never into a chat.
- delete_project, delete_environment, revoke_token and delete_token need the exact name or label to confirm.
- An invite takes effect only when the invited person accepts it, signed in.
- Granting or revoking an agent's access is done by the person in the browser, never by the agent.

Console: ${SIGN_IN_URL}
`
		: '';
	const body = `# Skill Forge Cloud

> Keeps the same skills (written guides that coding agents follow) in every project${CONSOLE_LIVE ? ', and tests whether a skill helps on your own work' : ''}. Skill Forge, its open-source part, is a git registry of versioned skills,
> instructions and subagents: repositories declare skills and version ranges in skill-forge.json, and
> \`skf sync\` vendors exact copies with a SHA-256 lockfile.

If a person pasted "${AGENT_PROMPT}", help them with the steps below.

- Source and CLI (Apache-2.0): ${REPO_URL}
- Skill catalog: ${SITE_URL}/skills
- The basics and links to the full documentation on GitHub: ${SITE_URL}/docs
- How Claude cloud sessions get and keep your rules and skills: ${SITE_URL}/docs#cloud-sessions (in full: ${REPO_URL}/blob/main/docs/HARNESS.md)
- Catalog snapshot: commit ${catalog.source.commit} of ${catalog.source.repo}, registry ${catalog.registryVersion}

## Set up Skill Forge in a repository

Works with Claude Code, Codex, Copilot CLI and Grok Build.

1. Install the CLI (Node 18 or later): \`${INSTALL_COMMAND}\`
2. Choose skills from the catalog (list below). In the repo, \`skf project init\` writes
   \`skill-forge.json\` and \`skf project add <name>...\` declares each skill at a caret range of its
   current version. The result looks like this:

\`\`\`json
{
  "schemaVersion": 2,
  "skills": {
    "dependencies": {
${pinned}
    }
  }
}
\`\`\`

3. Run \`skf sync\`. It resolves each range, copies the skill files into the repo and writes
   \`skill-forge.lock.json\` with each skill's version and SHA-256 hash. Commit both.
4. In CI, run \`skf sync --check\`: it exits 1 when a vendored copy was edited by hand
   or no longer matches the newest version in the range \`skill-forge.json\` accepts.

## Use one skill once

If the person wants a skill for one task only, without adding it to the repo, read that skill's own
guide and follow it: ${skillGuideUrl('<name>')} (for example ${skillGuideUrl('security-baseline')}).
It links the skill's files at the catalog's commit and says how to keep the skill later.

## What skf does and does not do

- It copies skill files and writes the lockfile; it runs no skill code.
- It installs into the folders each agent tool already reads, such as \`.claude/skills\`.
- Changes to the public registry go through reviewed pull requests: ${REPO_URL}
${mcp}
## Skills

${skills}
`;
	return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
