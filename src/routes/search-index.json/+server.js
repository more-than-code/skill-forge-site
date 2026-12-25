// The search index, written at build time: one entry per skill, tag and group, plus the site's
// main pages. /search.js fetches it and searches in the browser; nothing runs on a server.
import { catalog, tagCounts } from '$lib/catalog';
import { CONSOLE_LIVE } from '$lib/flags.js';
import { GROUPS, groupSkills, skillGroup, skillLine } from '$lib/groups.js';

export const prerender = true;

export function GET() {
	const skills = catalog.skills.map((skill) => ({
		kind: 'Skill',
		title: skill.name,
		url: `/skills/${skill.name}`,
		line: skillLine(skill.name),
		keys: [skill.name, skill.tags.join(' '), skillGroup(skill.name)?.title ?? '', skill.description].map((s) => s.toLowerCase())
	}));
	const tags = tagCounts().map(({ tag, count }) => ({
		kind: 'Tag',
		title: tag,
		url: `/tags/${tag}`,
		line: `${count} skill${count === 1 ? '' : 's'} tagged ${tag}`,
		keys: [tag, '', '', ''].map((s) => s.toLowerCase())
	}));
	const counts = new Map(groupSkills(catalog.skills).map(({ group, skills }) => [group.id, skills.length]));
	const groups = GROUPS.filter((group) => counts.has(group.id)).map((group) => ({
		kind: 'Group',
		title: group.title,
		url: `/skills#${group.id}`,
		line: `${group.blurb} ${counts.get(group.id)} skills.`,
		keys: [group.title, '', '', group.blurb].map((s) => s.toLowerCase())
	}));
	const pages = [
		{ title: 'Home: the forge loop', url: '/', line: CONSOLE_LIVE ? 'Bring, use, evaluate, evolve and share your own skills.' : 'Bring, use, evolve and share your own skills; evaluation is coming.', text: 'home forge loop bring your own skills byos evaluate evolve share agent engineering' },
		{ title: 'How to install skf', url: '/docs#install', line: 'Install the CLI and pin your first skill.', text: 'install skf cli npm sync pin lock' },
		{ title: 'Compared with other tools', url: '/#compare', line: 'Claude Code plugins, skills CLI, OpenSkills and Skillry.', text: 'compare comparison claude code plugins skills.sh skills cli openskills skillry marketplace' },
		{ title: 'Docs', url: '/docs', line: 'Install, set up with your agent, and the full documentation on GitHub.', text: 'docs documentation manifest skill-forge.json lockfile sync check ci registry architecture mcp agent setup' },
		{ title: 'Claude cloud sessions', url: '/docs#cloud-sessions', line: 'How cloud sessions get your rules and skills and stay up to date.', text: 'harness cloud threads setup script installer refresh hook doctor usage push rules skf-cloud' },
		{ title: 'Privacy', url: '/privacy', line: 'What this website records when you visit.', text: 'privacy cookies ip address visit counting analytics goatcounter cloudflare' },
		{ title: 'All skills', url: '/skills', line: `The full catalog, ${catalog.counts.skills} skills by group.`, text: 'all skills catalog browse list' }
	].map((page) => ({ kind: 'Page', title: page.title, url: page.url, line: page.line, keys: [page.title, '', '', page.text].map((s) => s.toLowerCase()) }));
	return new Response(JSON.stringify([...skills, ...groups, ...tags, ...pages]), {
		headers: { 'Content-Type': 'application/json' }
	});
}
