import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
// Pure helpers for scripts/catalog.mjs, kept separate so tests can import them without a checkout.

const NAME = /^[a-z0-9][a-z0-9-]{0,63}$/;
// The name a skill is declared by: its short name, or <namespace>/<short name> for a third-party skill added since
// namespaces (skill-forge-cloud issue #122). A namespace is a GitHub owner in lower case, with `.github` added when
// an organization on SKF Cloud already holds that name.
const SKILL_NAME = /^(?:(?=[a-z0-9-]{1,39}[./])[a-z0-9]+(?:-[a-z0-9]+)*(?:\.github)?\/)?[a-z0-9][a-z0-9-]{0,63}$/;
const VERSION = /^\d+\.\d+\.\d+$/;
const SKILL_PATH = /^inventory\/skills\/[a-z0-9][a-z0-9-]{0,63}$/;
// A file path inside a skill folder: plain segments, no dot-only segments, nothing a URL would read specially.
const FILE_PATH = /^(?!.*(^|\/)\.\.?(\/|$))[A-Za-z0-9._-]+(\/[A-Za-z0-9._-]+)*$/;

// A git committer date (git log --format=%cI): when a skill was added and last changed.
const DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(Z|[+-]\d{2}:\d{2})$/;
// The product or connector a skill needs (skill-forge registry `requires`, DD 588y): plain words only,
// since it reaches pages and llms.txt as text.
const REQUIRES = /^[A-Za-z0-9](?:[A-Za-z0-9 .&+'()-]{0,58}[A-Za-z0-9.)])?$/;
// A third-party skill's requires as its catalog row has it: plain text, up to 200 characters, which may list
// versions and tools (HyperFrames: "Node 22.19+, FFmpeg, npm; install with ..."). The page shows a short one as a
// chip and a longer one as a line of text; llms.txt has it in full.
const REQUIRES_NOTE = /^[A-Za-z0-9](?:[A-Za-z0-9 .,;:&+'()\/-]{0,198}[A-Za-z0-9.)])?$/;
export const PATTERNS = { NAME, SKILL_NAME, VERSION, SKILL_PATH, FILE_PATH, DATE, REQUIRES, REQUIRES_NOTE };

/**
 * The `description` from a SKILL.md YAML frontmatter block. Handles the forms the registry uses:
 * plain (with continuation lines), single-line quoted, and folded (`>`) or literal (`|`) block
 * scalars. Forms it cannot read correctly throw rather than publish a mangled description. Whitespace is collapsed, because
 * the site shows it as one paragraph.
 * @param {string} text
 * @returns {string}
 */
export function frontmatterDescription(text) {
	const match = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---[ \t]*(\r?\n|$)/.exec(text);
	if (!match) return '';
	const lines = match[1].split(/\r?\n/);
	const start = lines.findIndex((line) => /^description:/.test(line));
	if (start === -1) return '';
	let value = lines[start].slice('description:'.length).trim();
	if (/^[>|][+-]?$/.test(value)) {
		const block = [];
		for (const line of lines.slice(start + 1)) {
			if (line.trim() !== '' && !/^\s/.test(line)) break;
			block.push(line.trim());
		}
		value = block.join(' ');
	} else if (/^['"]/.test(value)) {
		// Single-line quoted scalars only; '' is YAML's escaped single quote.
		const quote = value[0];
		if (value.length < 2 || !value.endsWith(quote)) throw new Error('description: multi-line or unclosed quoted scalar is not supported');
		value = value.slice(1, -1);
		if (quote === "'") value = value.replaceAll("''", "'");
		else if (value.includes('\\')) throw new Error('description: escapes in double-quoted scalars are not supported');
	} else {
		// A plain scalar may continue on more-indented lines.
		for (const line of lines.slice(start + 1)) {
			if (!/^\s+\S/.test(line)) break;
			value += ' ' + line.trim();
		}
	}
	return value.replace(/\s+/g, ' ').trim();
}

// CJK scripts (Han, Hiragana, Katakana, Hangul, Bopomofo) and full-width punctuation. The site is in
// English, so it shows none of these, even where a SKILL.md carries inline terms such as "主色 primary".
export const CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Bopomofo}\u3000-\u303F\uFF00-\uFFEF]/u;
const CJK_RUN = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Bopomofo}\u3000-\u303F\uFF00-\uFFEF]+/gu;

/**
 * A SKILL.md description with its inline CJK terms taken out: a term before its English word
 * ("主色 primary" becomes "primary") or a term in a list before a colon or bracket ('"quiet UI", 安静的页面:'
 * becomes '"quiet UI":'). Throws if any remains, so the snapshot fails rather than the page.
 * @param {string} text
 * @param {string} name the skill, for the message
 */
export function englishOnly(text, name) {
	const out = text
		.replace(new RegExp(`\\s*,\\s*${CJK_RUN.source}\\s*(?=[:)\\]])`, 'gu'), '')
		.replace(new RegExp(`${CJK_RUN.source}\\s+`, 'gu'), '')
		.replace(/\s+/g, ' ')
		.trim();
	if (CJK.test(out)) throw new Error(`description of ${name} still has CJK text after removing inline terms`);
	return out;
}

/**
 * A fit part marked as a skill links to that skill's page, so it must be in the catalog.
 * @param {any[]} skills
 */
export function checkFits(skills) {
	const names = new Set(skills.map((skill) => skill.name));
	for (const skill of skills) {
		for (const part of skill.showcase?.fit?.parts ?? []) {
			if (part.skill && !names.has(part.name)) throw new Error(`showcase: ${skill.name} fit part ${part.name} is not a catalog skill`);
		}
	}
}

/**
 * What the Site reads from the skill-forge registry: installable skills with what a visitor needs, plus
 * counts of the other artifact kinds. Throws on names, versions or tags the site could not
 * show safely, so a bad registry fails the snapshot instead of the page.
 * @param {any} registry parsed registry.json
 * @param {(skill: any) => { description: string, files: string[], added: string, updated: string }} readSkill
 * @param {string} license the registry's own licence (repoLicense), which covers every skill with no upstream block
 */
export function buildCatalog(registry, readSkill, license) {
	if (!LICENSE_ID.test(license ?? '')) throw new Error(`bad registry licence: ${license}`);
	const skills = registry.skills
		// A retired skill is a stub kept only so old pins still resolve; it names its replacement, so the
		// Site does not offer it.
		.filter((skill) => skill.type === 'skill' && skill.installable !== false && !(skill.tags ?? []).includes('retired'))
		.map((skill) => {
			if (!NAME.test(skill.name)) throw new Error(`bad skill name: ${skill.name}`);
			if (!VERSION.test(skill.version)) throw new Error(`bad version for ${skill.name}: ${skill.version}`);
			if (!SKILL_PATH.test(skill.path)) throw new Error(`bad path for ${skill.name}: ${skill.path}`);
			const tags = skill.tags ?? [];
			for (const tag of tags) if (!NAME.test(tag)) throw new Error(`bad tag on ${skill.name}: ${tag}`);
			const { description, files, added, updated } = readSkill(skill);
			if (!DATE.test(added ?? '') || !DATE.test(updated ?? '') || Date.parse(added) > Date.parse(updated)) {
				throw new Error(`bad added/updated dates for ${skill.name}: ${added} / ${updated}`);
			}
			if (!description) throw new Error(`no description in ${skill.name}/SKILL.md`);
			const shown = englishOnly(description, skill.name);
			for (const file of files) if (!FILE_PATH.test(file)) throw new Error(`bad file in ${skill.name}: ${file}`);
			if (skill.requires !== undefined && !(typeof skill.requires === 'string' && REQUIRES.test(skill.requires))) {
				throw new Error(`bad requires for ${skill.name}: ${skill.requires}`);
			}
			return {
				name: skill.name,
				version: skill.version,
				// Where the skill's files live when not in the snapshot's registry commit (a catalog skill); null here.
				source: null,
				tags,
				description: shown,
				path: skill.path,
				files,
				added,
				updated,
				origin: skillOrigin(skill.upstream, skill.name, license),
				requires: skill.requires ?? null,
				showcase: null
			};
		})
		.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
	return {
		registryVersion: registry.version,
		skills,
		counts: {
			skills: skills.length,
			subagentSets: (registry.managedSubagents ?? []).length,
			hookSets: (registry.managedHooks ?? []).length,
			instructionVariants: (registry.instructionVariants ?? []).length
		}
	};
}

// ---- Skills from the SKF Cloud catalog (skill-forge issue #190, section 4; official ones since skill-forge-cloud issue #163) ----

export const CLOUD_CATALOG_URL = 'https://ingest.skillforgecloud.com/catalog/v1/skills';
const COMMIT = /^[0-9a-f]{40}$/;

/** The public copy of the official skills that a daily job fills from SKF Cloud. */
export const COPY_REPO = 'more-than-code/skill-forge-skills';

/**
 * An official row published in SKF Cloud has no repository of its own (skill-forge-cloud issue #163, stage 4), so
 * its files are linked, and dated, in the public copy at the commit `copy` has checked out. Throws unless the copy
 * holds exactly the row's files. Any other row is returned as it is.
 * @param {any} row
 * @param {{ commit: string, files: (path: string) => string[], read: (path: string) => Uint8Array }} copy
 */
export function inPublicCopy(row, copy) {
	if (row?.official !== true || row.status !== 'live' || row.commit) return row;
	const name = String(row.name);
	if (!NAME.test(name)) throw new Error(`catalog: bad skill name: ${name}`);
	const path = `skills/${name}`;
	const listed = Object.entries(row.files ?? {});
	const same = copy.files(path).length === listed.length && listed.every(([file, hash]) =>
		FILE_PATH.test(file) && copy.files(path).includes(file) && `sha256-${createHash('sha256').update(copy.read(`${path}/${file}`)).digest('base64')}` === hash);
	if (!same) throw new Error(`catalog: ${COPY_REPO} does not hold ${name} ${row.version} yet; run its fill workflow, then refresh again`);
	return { ...row, source: `github:${COPY_REPO}`, commit: copy.commit, path };
}

/**
 * The live skills of SKF Cloud's public catalog (GET /catalog/v1/skills), official and third-party, that the
 * registry snapshot lacks, in the snapshot's skill shape: each at the catalog's pinned commit of its GitHub repository.
 * An official skill's description is its SKILL.md's, from the text SKF Cloud stores and checked against the catalog's hash.
 * The registry wins a name both have, as the installer does. Throws on anything the site could not show
 * safely, so a bad answer fails the refresh instead of the page.
 * @param {any} answer the parsed catalog answer
 * @param {Set<string>} registryNames the names the registry snapshot already has
 * @param {(skill: { repo: string, commit: string, path: string, files: string[] }) => { added: string, updated: string }} readDates
 *   the skill's dates from its author's history at the pinned commit
 * @param {(row: any) => Uint8Array} readText an official skill's stored SKILL.md
 * @param {(name: string) => any} readShowcase an official skill's showcase.json, or null
 * @returns {{ skills: any[], droppedRequires: string[] }}
 */
export function cloudSkills(answer, registryNames, readDates, readText, readShowcase) {
	if (!answer || answer.v !== 1 || !Array.isArray(answer.skills)) throw new Error('catalog: the SKF Cloud answer is not a v1 catalog');
	const droppedRequires = [];
	const skills = answer.skills
		.filter((row) => row && row.status === 'live' && !registryNames.has(row.name))
		.map((row) => {
			const name = String(row.name);
			if (!SKILL_NAME.test(name)) throw new Error(`catalog: bad skill name: ${name}`);
			if (!VERSION.test(row.version ?? '')) throw new Error(`catalog: bad version for ${name}: ${row.version}`);
			const github = GITHUB_SOURCE.exec(row.source ?? '');
			if (!github) throw new Error(`catalog: ${name} is not from GitHub: ${row.source}`);
			if (!COMMIT.test(row.commit ?? '')) throw new Error(`catalog: bad commit for ${name}: ${row.commit}`);
			if (!FILE_PATH.test(row.path ?? '')) throw new Error(`catalog: bad path for ${name}: ${row.path}`);
			if (!LICENSE_ID.test(row.license ?? '')) throw new Error(`catalog: bad licence for ${name}: ${row.license}`);
			if (!AUTHOR.test(row.author ?? '')) throw new Error(`catalog: bad author for ${name}: ${row.author}`);
			const tags = row.tags ?? [];
			if (!Array.isArray(tags)) throw new Error(`catalog: bad tags on ${name}`);
			for (const tag of tags) if (!NAME.test(tag)) throw new Error(`catalog: bad tag on ${name}: ${tag}`);
			const files = Object.keys(row.files ?? {}).sort();
			if (!files.includes('SKILL.md')) throw new Error(`catalog: ${name} has no SKILL.md`);
			for (const file of files) if (!FILE_PATH.test(file)) throw new Error(`catalog: bad file in ${name}: ${file}`);
			const official = row.official === true;
			let summary = String(row.summary ?? '').replace(/\s+/g, ' ').trim();
			if (official) {
				const text = readText(row);
				if (`sha256-${createHash('sha256').update(text).digest('base64')}` !== row.files['SKILL.md']) {
					throw new Error(`catalog: ${name}'s SKILL.md does not match the catalog's hash`);
				}
				summary = frontmatterDescription(new TextDecoder().decode(text));
			}
			if (!summary) throw new Error(`catalog: ${name} has no summary`);
			// Kept in full when it is plain text; anything else is left out and named.
			let requires = null;
			if (row.requires) {
				if (typeof row.requires === 'string' && REQUIRES_NOTE.test(row.requires)) requires = row.requires;
				else droppedRequires.push(name);
			}
			const repo = row.source.slice('github:'.length);
			const { added, updated } = readDates({ repo, commit: row.commit, path: row.path, files });
			if (!DATE.test(added ?? '') || !DATE.test(updated ?? '') || Date.parse(added) > Date.parse(updated)) {
				throw new Error(`catalog: bad added/updated dates for ${name}: ${added} / ${updated}`);
			}
			const showcase = official ? readShowcase(name) : null;
			return {
				name,
				version: row.version,
				source: { repo, commit: row.commit },
				tags,
				description: englishOnly(summary, name),
				path: row.path,
				files,
				added,
				updated,
				origin: { official, author: row.author, license: row.license },
				requires,
				showcase: showcase ? checkShowcase(showcase, name) : null
			};
		});
	return { skills, droppedRequires };
}

// ---- Who wrote a skill, and its licence (skill-forge issue #46: the optional upstream block) ----

const LICENSE_ID = /^[A-Za-z0-9][A-Za-z0-9.+-]{0,63}$/;
const GITHUB_SOURCE = /^github:([A-Za-z0-9](?:[A-Za-z0-9-]{0,38}))\/[A-Za-z0-9._-]{1,100}$/;
// GitHub owners whose display name differs from their login.
const OWNER_NAMES = /** @type {Record<string, string>} */ ({ anthropics: 'Anthropic' });
// "Copyright (c) 2025 Jane Doe." -> "Jane Doe"
const COPYRIGHT = /^Copyright\s+(?:\(c\)\s*|©\s*)?(?:\d{4}(?:\s*[-,]\s*\d{4})*\s+)?(.+?)\.?\s*$/i;
const AUTHOR = /^[\p{L}\p{N}][\p{L}\p{N} .,&'-]{0,79}$/u;

/**
 * The registry's licence from its LICENSE file. Releases before 2026-11-30 are MIT, later ones Apache 2.0.
 * @param {string} text
 */
export function repoLicense(text) {
	if (/Apache License\s+Version 2\.0/.test(text)) return 'Apache-2.0';
	if (/^MIT License/m.test(text) || /Permission is hereby granted, free of charge/.test(text)) return 'MIT';
	throw new Error('LICENSE is neither Apache 2.0 nor MIT');
}

/**
 * Who a skill is by and its licence. No upstream block means Skill Forge's own skill under the
 * registry's licence; with one, the author is the GitHub owner of its source or, for an installed
 * plugin copy, the holder in its copyright line.
 * @param {any} upstream
 * @param {string} name the skill, for messages
 * @param {string} license the registry's licence
 * @returns {{ official: boolean, author: string, license: string }}
 */
export function skillOrigin(upstream, name, license) {
	if (upstream === undefined) return { official: true, author: 'Skill Forge', license };
	if (!upstream || typeof upstream !== 'object') throw new Error(`bad upstream for ${name}`);
	if (!LICENSE_ID.test(upstream.license ?? '')) throw new Error(`bad upstream licence for ${name}: ${upstream.license}`);
	const source = String(upstream.source ?? '');
	const github = GITHUB_SOURCE.exec(source);
	let author;
	if (github) author = OWNER_NAMES[github[1]] ?? github[1];
	else if (source.startsWith('plugin:')) author = COPYRIGHT.exec(String(upstream.copyright ?? ''))?.[1];
	else throw new Error(`unknown upstream source for ${name}: ${source}`);
	if (!author || !AUTHOR.test(author)) throw new Error(`no author for ${name} from its upstream block`);
	return { official: false, author, license: upstream.license };
}

// ---- Skill showcases (skill-forge docs/SHOWCASE.md): showcase/<skill>/showcase.json ----

const IMAGE_FILE = /^[a-z0-9][a-z0-9-]{0,63}\.(png|jpg|webp)$/;
const HEX = /^#[0-9A-Fa-f]{6}$/;
// No control, bidi-override or invisible format characters (same rule as skill-forge lib/showcase.js).
const LINE = /^[^\u0000-\u001F\u007F-\u009F\u200B-\u200F\u2028-\u202E\u2066-\u2069\uFEFF]+$/;
const BLOCK = /^[^\u0000-\u0009\u000B-\u001F\u007F-\u009F\u200B-\u200F\u2028-\u202E\u2066-\u2069\uFEFF]+$/;
// Same caps as skill-forge: SVG text does not wrap, so lengths fit the boxes in Showcase.svelte.
export const SHOWCASE_LIMITS = { stageName: 18, stageLine: 26, swatchName: 10, imageBytes: 512 * 1024 };
// Explainer diagrams (model, operation, fit): same caps as skill-forge EXPLAINER_LIMITS.
export const EXPLAINER_LIMITS = {
	layerName: 36, layerHolds: 56, layerOwner: 40, layerOwnerNote: 44,
	boxName: 22, boxLine: 32, stepName: 24, partName: 26, partLine: 30,
	caption: 200, ask: 100, get: 200,
	headName: 36, headOwner: 24, stepWhere: 16, stepGate: 30,
	tools: 28,
	highlightTitle: 40, highlightLine: 100
};
// What a fit part is to the skill (skill-forge FIT_RELATIONS), and the label drawn on its connector.
export const FIT_RELATIONS = { calls: 'calls', 'called-by': 'called by', 'hands-to': 'hands to', instead: 'use instead', follows: 'can follow' };

export const SHOWCASE_PATTERNS = { IMAGE_FILE, HEX };

/** @param {any} value @param {string} where @param {number} max @param {RegExp} [pattern] @returns {string} */
function str(value, where, max, pattern = LINE) {
	if (typeof value !== 'string' || value.trim() === '' || value.length > max || !pattern.test(value)) {
		throw new Error(`showcase: ${where} must be printable text of at most ${max} characters`);
	}
	if (CJK.test(value)) throw new Error(`showcase: ${where} must be in English (the site shows no CJK text)`);
	return value;
}

/** @param {any} value @param {string} where @param {number} min @param {number} max @returns {any[]} */
function arr(value, where, min, max) {
	if (!Array.isArray(value) || value.length < min || value.length > max) {
		throw new Error(`showcase: ${where} must be a list of ${min} to ${max} items`);
	}
	return value;
}

/** @param {any[]} stages @param {string} name */
function oneAccent(stages, name) {
	if (stages.filter((stage) => stage?.accent === true).length > 1) throw new Error(`showcase: ${name} has more than one accent stage`);
	return stages;
}

/** @param {any} box @param {string} where @param {number} nameMax @param {number} min @param {number} max @param {number} lineMax */
function box(box, where, nameMax, min, max, lineMax) {
	if (!box || typeof box !== 'object') throw new Error(`showcase: ${where} is not an object`);
	return {
		name: str(box.name, `${where}.name`, nameMax),
		lines: arr(box.lines ?? (min === 0 ? [] : undefined), `${where}.lines`, min, max).map((line, j) => str(line, `${where}.lines[${j}]`, lineMax))
	};
}

/** @param {any} object @param {string} where */
function figure(object, where) {
	if (!object || typeof object !== 'object') throw new Error(`showcase: ${where} is not an object`);
	return {
		title: str(object.title, `${where}.title`, 120),
		caption: object.caption === undefined ? null : str(object.caption, `${where}.caption`, EXPLAINER_LIMITS.caption)
	};
}

/** The step (1-based) a read's or output's connector meets, or null for the skill's name row. @param {any} b @param {number} steps @param {string} where */
function stepOf(b, steps, where) {
	if (b?.step === undefined) return null;
	if (!Number.isInteger(b.step) || b.step < 1 || b.step > steps) throw new Error(`showcase: ${where}.step must be a step number from 1 to ${steps}`);
	return b.step;
}

// The explainer icons the Site draws from Lucide (src/lib/ExplainerIcon.svelte); skill-forge validate limits how many kinds a page uses.
const ICONS = ['machine', 'cloud', 'person', 'repo', 'tracker', 'files', 'lock'];

/** A box's icon, or null. @param {any} value @param {string} where */
function iconOf(value, where) {
	if (value === undefined) return null;
	if (!ICONS.includes(value)) throw new Error(`showcase: ${where} must be one of ${ICONS.join(', ')}`);
	return value;
}

/** Example tools that fill a read's or output's role, on one line, or null. @param {any} value @param {string} where */
function toolsOf(value, where) {
	if (value === undefined) return null;
	const tools = arr(value, where, 1, 3).map((tool, j) => str(tool, `${where}[${j}]`, EXPLAINER_LIMITS.tools));
	if (tools.join(', ').length > EXPLAINER_LIMITS.tools) throw new Error(`showcase: ${where} must fit one line of ${EXPLAINER_LIMITS.tools} characters`);
	return tools;
}

/** A fit part's relation, as the label the page draws, or null. @param {any} value @param {string} where */
function relationOf(value, where) {
	if (value === undefined) return null;
	if (!Object.hasOwn(FIT_RELATIONS, value)) throw new Error(`showcase: ${where} must be one of ${Object.keys(FIT_RELATIONS).join(', ')}`);
	return FIT_RELATIONS[/** @type {keyof typeof FIT_RELATIONS} */ (value)];
}

/**
 * The optional explainer sections (skill-forge docs/SHOWCASE.md): model, operation, fit, useCases.
 * Each is null when absent. Fit parts marked as skills are checked against the catalog in buildCatalog.
 * @param {any} data @param {string} name
 */
function explainer(data, name) {
	const L = EXPLAINER_LIMITS;
	const at = (/** @type {string} */ path) => `${name} ${path}`;
	const model =
		data.model === undefined
			? null
			: {
					...figure(data.model, at('model')),
					heads:
						data.model.heads === undefined
							? null
							: {
									name: str(data.model.heads?.name, at('model.heads.name'), L.headName),
									owner: str(data.model.heads?.owner, at('model.heads.owner'), L.headOwner)
								},
					layers: oneAccent(arr(data.model.layers, at('model.layers'), 2, 6), name).map((layer, i) => {
						const where = at(`model.layers[${i}]`);
						if (!layer || typeof layer !== 'object') throw new Error(`showcase: ${where} is not an object`);
						return {
							name: str(layer.name, `${where}.name`, L.layerName),
							holds: str(layer.holds, `${where}.holds`, L.layerHolds),
							owner: str(layer.owner, `${where}.owner`, L.layerOwner),
							ownerNote: layer.ownerNote === undefined ? null : str(layer.ownerNote, `${where}.ownerNote`, L.layerOwnerNote),
							accent: layer.accent === true
						};
					})
				};
	const op = data.operation;
	const operation =
		op === undefined
			? null
			: {
					...figure(op, at('operation')),
					steps: arr(op.steps, at('operation.steps'), 2, 5).map((b, i) => {
						const where = at(`operation.steps[${i}]`);
						return {
							...box(b, where, L.stepName, 0, 2, L.boxLine),
							where: b.where === undefined ? null : str(b.where, `${where}.where`, L.stepWhere),
							gate: b.gate === undefined ? null : str(b.gate, `${where}.gate`, L.stepGate),
							icon: iconOf(b.icon, `${where}.icon`)
						};
					}),
					reads: arr(op.reads, at('operation.reads'), 1, 4).map((b, i) => ({
						...box(b, at(`operation.reads[${i}]`), L.boxName, 1, 2, L.boxLine),
						step: stepOf(b, op.steps.length, at(`operation.reads[${i}]`)),
						icon: iconOf(b.icon, at(`operation.reads[${i}].icon`)),
						tools: toolsOf(b.tools, at(`operation.reads[${i}].tools`))
					})),
					outputs: arr(op.outputs, at('operation.outputs'), 1, 4).map((b, i) => ({
						...box(b, at(`operation.outputs[${i}]`), L.boxName, 1, 3, L.boxLine),
						step: stepOf(b, op.steps.length, at(`operation.outputs[${i}]`)),
						icon: iconOf(b.icon, at(`operation.outputs[${i}].icon`)),
						tools: toolsOf(b.tools, at(`operation.outputs[${i}].tools`))
					}))
				};
	const fit =
		data.fit === undefined
			? null
			: {
					...figure(data.fit, at('fit')),
					parts: arr(data.fit.parts, at('fit.parts'), 1, 4).map((part, i) => ({
						...box(part, at(`fit.parts[${i}]`), L.partName, 1, 2, L.partLine),
						skill: part.skill === true,
						relation: relationOf(part.relation, at(`fit.parts[${i}].relation`))
					}))
				};
	const useCases =
		data.useCases === undefined
			? null
			: arr(data.useCases, at('useCases'), 2, 6).map((use, i) => {
					const where = at(`useCases[${i}]`);
					if (!use || typeof use !== 'object') throw new Error(`showcase: ${where} is not an object`);
					return { ask: str(use.ask, `${where}.ask`, L.ask), get: str(use.get, `${where}.get`, L.get) };
				});
	// highlights: the two or three points a visitor takes from the page at a glance.
	const highlights =
		data.highlights === undefined
			? null
			: arr(data.highlights, at('highlights'), 2, 3).map((item, i) => {
					const where = at(`highlights[${i}]`);
					if (!item || typeof item !== 'object') throw new Error(`showcase: ${where} is not an object`);
					return { title: str(item.title, `${where}.title`, L.highlightTitle), line: str(item.line, `${where}.line`, L.highlightLine) };
				});
	return { highlights, model, operation, fit, useCases };
}

/**
 * A showcase.json reduced to the fields the site shows, each checked. Throws on anything else,
 * so a bad showcase fails the snapshot instead of the page. Unknown fields are dropped.
 * @param {any} data
 * @param {string} name the skill
 */
export function checkShowcase(data, name) {
	const at = (/** @type {string} */ path) => `${name} ${path}`;
	if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error(`showcase: ${name} is not an object`);
	if (data.howItWorks === undefined && data.operation === undefined) throw new Error(`showcase: ${name} needs howItWorks or operation`);
	const how = data.howItWorks;
	return {
		value: str(data.value, at('value'), 400),
		howItWorks:
			how === undefined
				? null
				: {
						title: str(how?.title, at('howItWorks.title'), 120),
						stages: oneAccent(arr(how?.stages, at('howItWorks.stages'), 2, 4), name).map((stage, i) => ({
							name: str(stage?.name, at(`stages[${i}].name`), SHOWCASE_LIMITS.stageName),
							lines: arr(stage?.lines, at(`stages[${i}].lines`), 1, 4).map((line, j) => str(line, at(`stages[${i}].lines[${j}]`), SHOWCASE_LIMITS.stageLine)),
							accent: stage?.accent === true
						}))
					},
		...explainer(data, name),
		workflow: arr(data.workflow, at('workflow'), 2, 6).map((step, i) => str(step, at(`workflow[${i}]`), 200)),
		inAction: arr(data.inAction ?? [], at('inAction'), 0, 6).map((item, i) => {
			const where = at(`inAction[${i}]`);
			if (!item || typeof item !== 'object') throw new Error(`showcase: ${where} is not an object`);
			const kinds = ['image', 'excerpt', 'swatches'].filter((kind) => item[kind] !== undefined);
			if (kinds.length !== 1) throw new Error(`showcase: ${where} needs exactly one of image, excerpt or swatches`);
			const base = { caption: str(item.caption, `${where}.caption`, 300), source: str(item.source, `${where}.source`, 200) };
			if (item.image !== undefined) {
				const file = item.image?.file;
				if (typeof file !== 'string' || !IMAGE_FILE.test(file)) throw new Error(`showcase: ${where}.image.file is not a plain image name`);
				return { ...base, kind: 'image', file, alt: str(item.image.alt, `${where}.image.alt`, 200) };
			}
			if (item.excerpt !== undefined) return { ...base, kind: 'excerpt', excerpt: str(item.excerpt, `${where}.excerpt`, 1500, BLOCK) };
			return {
				...base,
				kind: 'swatches',
				swatches: arr(item.swatches, `${where}.swatches`, 1, 16).map((swatch, j) => {
					if (typeof swatch?.hex !== 'string' || !HEX.test(swatch.hex)) throw new Error(`showcase: ${where}.swatches[${j}].hex must be #RRGGBB`);
					return { name: str(swatch.name, `${where}.swatches[${j}].name`, SHOWCASE_LIMITS.swatchName), hex: swatch.hex };
				})
			};
		})
	};
}

/**
 * A file's bytes as committed at HEAD, or null when it is not committed as a regular file (missing,
 * a symlink or a submodule). Reading the blob, not the worktree, means no link can pull in a file
 * from outside the checkout.
 * @param {string} repo
 * @param {string} rel
 * @returns {Buffer | null}
 */
export function trackedBlob(repo, rel) {
	const entry = execFileSync('git', ['-C', repo, 'ls-files', '-s', '--', rel], { encoding: 'utf8' }).trim();
	const match = /^(100644|100755) [0-9a-f]+ 0\t(.+)$/.exec(entry);
	if (!match || match[2] !== rel) return null;
	return execFileSync('git', ['-C', repo, 'cat-file', 'blob', `HEAD:${rel}`], { maxBuffer: 16 * 1024 * 1024 });
}

/**
 * Throws unless the bytes are a PNG, JPEG or WebP image matching the file's extension and within the size cap.
 * @param {Buffer} bytes
 * @param {string} rel
 */
export function checkImage(bytes, rel) {
	if (bytes.length > SHOWCASE_LIMITS.imageBytes) throw new Error(`showcase: ${rel} is larger than 512 KB`);
	const ext = rel.slice(rel.lastIndexOf('.') + 1);
	const ok =
		(ext === 'png' && bytes.length > 8 && bytes.readUInt32BE(0) === 0x89504e47 && bytes.readUInt32BE(4) === 0x0d0a1a0a) ||
		(ext === 'jpg' && bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) ||
		(ext === 'webp' && bytes.length > 12 && bytes.toString('latin1', 0, 4) === 'RIFF' && bytes.toString('latin1', 8, 12) === 'WEBP');
	if (!ok) throw new Error(`showcase: ${rel} is not a ${ext} image`);
}

// ---- Skill dates from git history ----

/**
 * When a skill was added and when its content last changed, from the history of `repo` (a full
 * clone). Each tracked file is followed across renames (`--follow -M`); a pure rename (R100) is
 * not a change, so moving the inventory does not count as an update.
 * - added: the earliest commit that created the skill's SKILL.md.
 * - updated: the latest commit that changed any of its files' content; `added` when there is none.
 * Committer dates need not grow along history (rebases, squashes), so both are min/max over dates.
 * @param {string} repo @param {string} path the skill folder, e.g. inventory/skills/x @param {string[]} files relative to it
 * @returns {{ added: string, updated: string }}
 * @param {string} [rev] the commit whose history counts (default HEAD; a catalog skill uses its pinned commit)
 */
export function skillDates(repo, path, files, rev = 'HEAD') {
	const log = (/** @type {string} */ file) =>
		execFileSync('git', ['-C', repo, 'log', '--follow', '-M', '--format=@%cI', '--name-status', rev, '--', `${path}/${file}`], {
			encoding: 'utf8'
		});
	/** @type {{ file: string, date: string, status: string }[]} */
	const entries = [];
	for (const file of files) {
		let date = '';
		for (const line of log(file).split('\n')) {
			if (line.startsWith('@')) date = line.slice(1);
			else if (line.trim() !== '') entries.push({ file, date, status: line.split('\t')[0] });
		}
	}
	const time = (/** @type {string} */ iso) => Date.parse(iso);
	const adds = entries.filter((e) => e.file === 'SKILL.md' && e.status === 'A');
	if (adds.length === 0) throw new Error(`no commit adds ${path}/SKILL.md`);
	const added = adds.reduce((a, b) => (time(b.date) < time(a.date) ? b : a)).date;
	const changes = entries.filter((e) => e.status !== 'R100');
	const latest = changes.reduce((a, b) => (time(b.date) > time(a.date) ? b : a), { date: added }).date;
	return { added, updated: time(latest) < time(added) ? added : latest };
}
