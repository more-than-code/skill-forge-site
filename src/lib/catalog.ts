// The public catalog snapshot (src/lib/catalog.json, regenerated with `pnpm catalog`) and the
// figures the site shows. Every number here is computed from the snapshot; nothing is live.
import data from './catalog.json';
import { changeLabel, formatDate, recentSkills as recent } from './dates.js';
import { rawUrl, sourceUrl } from './links';

export { changeLabel, formatDate };

export type Skill = (typeof data.skills)[number];

export const catalog = data;

export function findSkill(name: string): Skill | undefined {
	return data.skills.find((skill) => skill.name === name);
}

/** Tags with how many skills carry each, most used first, then by name. */
export function tagCounts(): { tag: string; count: number }[] {
	const counts = new Map<string, number>();
	for (const skill of data.skills) for (const tag of skill.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
	return [...counts]
		.map(([tag, count]) => ({ tag, count }))
		.sort((a, b) => b.count - a.count || (a.tag < b.tag ? -1 : a.tag > b.tag ? 1 : 0));
}

/** The most recently added or changed skills in the snapshot, newest first. */
export function recentSkills(count: number): Skill[] {
	return recent(data.skills, count);
}

export function skillsWithTag(tag: string): Skill[] {
	return data.skills.filter((skill) => skill.tags.includes(tag));
}

/** The snapshot's date as "25 November 2026" (UTC, so the build does not depend on its machine's zone). */
/** The later of the registry commit and the SKF Cloud catalog read (snapshots before cloud.readAt have no read time). */
export function snapshotDate(): string {
	const readAt = (data as { cloud?: { readAt?: string } }).cloud?.readAt;
	const committed = data.source.committedAt;
	return formatDate(readAt && Date.parse(readAt) > Date.parse(committed) ? readAt : committed);
}

/** A skill's showcase as scripts/catalog-lib.mjs checkShowcase writes it (JSON import types lose the union). */
export type ShowcaseItem = { caption: string; source: string } & (
	| { kind: 'image'; file: string; alt: string }
	| { kind: 'excerpt'; excerpt: string }
	| { kind: 'swatches'; swatches: { name: string; hex: string }[] }
);

export type ShowcaseBox = { name: string; lines: string[] };
export type Showcase = {
	value: string;
	highlights: { title: string; line: string }[] | null;
	howItWorks: { title: string; stages: { name: string; lines: string[]; accent: boolean }[] } | null;
	model: {
		title: string;
		caption: string | null;
		heads: { name: string; owner: string } | null;
		layers: { name: string; holds: string; owner: string; ownerNote: string | null; accent: boolean }[];
	} | null;
	operation: {
		title: string;
		caption: string | null;
		reads: (ShowcaseBox & { step: number | null; icon: string | null; tools: string[] | null })[];
		steps: (ShowcaseBox & { where: string | null; gate: string | null; icon: string | null })[];
		outputs: (ShowcaseBox & { step: number | null; icon: string | null; tools: string[] | null })[];
	} | null;
	fit: { title: string; caption: string | null; parts: (ShowcaseBox & { skill: boolean; relation: string | null })[] } | null;
	useCases: { ask: string; get: string }[] | null;
	workflow: string[];
	inAction: ShowcaseItem[];
};

/** The product or connector a skill needs to work ("Briefed connector"), or null for a general skill.
 *  Snapshots from before the registry's `requires` field have no key at all. */
export function requiresOf(skill: Skill): string | null {
	return (skill as { requires?: string | null }).requires ?? null;
}

/** A requires short enough for a chip; a longer one (a third-party skill's list of tools) is a line of text. */
export function requiresIsShort(requires: string): boolean {
	return requires.length <= 40 && !/[,;:]/.test(requires);
}

export function showcaseOf(skill: Skill): Showcase | null {
	return (skill.showcase as Showcase | null) ?? null;
}

/** Where a skill's files live: its GitHub repository at the SKF Cloud catalog's
 *  pinned commit; a skill without a source (a third-party copy in the registry) in the snapshot's registry commit. Snapshots from before
 *  the SKF Cloud catalog have no `source` key. */
export function skillSource(skill: Skill): { repo: string; commit: string } {
	const own = (skill as { source?: { repo: string; commit: string } | null }).source;
	return own ?? { repo: data.source.repo, commit: data.source.commit };
}

const encodePath = (path: string) => path.split('/').map(encodeURIComponent).join('/');

/** A file of the skill on GitHub, at its commit. */
export function skillFileUrl(skill: Skill, file: string): string {
	const own = (skill as { source?: { repo: string; commit: string } | null }).source;
	if (!own) return sourceUrl(data.source.commit, `${skill.path}/${file}`);
	return `https://github.com/${own.repo}/tree/${own.commit}/${encodePath(`${skill.path}/${file}`)}`;
}

/** The raw text of a file of the skill, at its commit (what an agent reads). */
export function skillRawUrl(skill: Skill, file: string): string {
	const own = (skill as { source?: { repo: string; commit: string } | null }).source;
	if (!own) return rawUrl(data.source.commit, `${skill.path}/${file}`);
	return `https://github.com/${own.repo}/raw/${own.commit}/${encodePath(`${skill.path}/${file}`)}`;
}
