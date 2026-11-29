// Dates shown on the Site. Every date is shown as a calendar day in UTC, so a build gives the same
// text on any machine. Pure functions over the snapshot's skills, so tests can import them.

/** @param {string} iso @returns {string} "25 November 2026" */
export function formatDate(iso) {
	return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

/**
 * The skills most recently added or changed, newest first, ties by name.
 * @template {{ name: string, updated: string }} T
 * @param {T[]} skills @param {number} count @returns {T[]}
 */
export function recentSkills(skills, count) {
	return [...skills]
		.sort((a, b) => Date.parse(b.updated) - Date.parse(a.updated) || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
		.slice(0, count);
}

/** "Added" when a skill has not changed since the day it arrived, otherwise "Updated".
 * @param {{ added: string, updated: string }} skill @returns {'Added' | 'Updated'} */
export function changeLabel(skill) {
	return formatDate(skill.added) === formatDate(skill.updated) ? 'Added' : 'Updated';
}
