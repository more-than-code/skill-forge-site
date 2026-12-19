#!/usr/bin/env node
// Picks the steps a required CI job runs from the changed paths (Skill Forge core rule `gates`, skill
// `ci-gates`; adapted from skill-forge's .github/scripts/path-gates.mjs). The map is
// .github/path-gates.json: `checks` names every step the map can skip, and each group lists the paths it
// covers and the checks it may skip. A check is skipped only when every changed file is in a group that
// may skip it; a file in no group, an empty diff, or any error runs every check.
//
//   node .github/scripts/path-gates.mjs <base-ref> >> "$GITHUB_OUTPUT"
//
// prints `<check>=true` (run) or `<check>=false` (skip) for each check on stdout, and the decision on stderr.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const MAP = '.github/path-gates.json';

export function globToRegExp(glob) {
  let source = '';
  for (let i = 0; i < glob.length; i += 1) {
    const c = glob[i];
    if (c === '*' && glob[i + 1] === '*') {
      i += 1;
      if (glob[i + 1] === '/') { i += 1; source += '(?:.*/)?'; } else source += '.*';
    } else if (c === '*') source += '[^/]*';
    else if (c === '?') source += '[^/]';
    else source += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${source}$`);
}

export const matchesAny = (globs, file) => (globs || []).some((glob) => globToRegExp(glob).test(file));

// files: changed paths. Returns each file's groups and the checks every file may skip.
export function classify(map, files) {
  const groupsOf = {};
  for (const file of files) {
    groupsOf[file] = (map.groups || []).filter((group) => matchesAny(group.paths, file)).map((group) => group.name);
  }
  const everyFileIn = files.length > 0 && files.every((file) => groupsOf[file].length > 0);
  const skip = everyFileIn
    ? (map.checks || []).filter((check) =>
      files.every((file) => map.groups.some((group) => groupsOf[file].includes(group.name) && (group.skip || []).includes(check))))
    : [];
  return { groupsOf, skip };
}

export function outputs(checks, skip) {
  return checks.map((check) => `${check}=${skip.includes(check) ? 'false' : 'true'}`);
}

// Changed paths between base and HEAD. --no-renames lists a moved file under both its old and new
// path, so moving a file out of a group still counts the path it left.
export function changedFiles(base, cwd = REPO) {
  return execFileSync('git', ['diff', '--name-only', '--no-renames', '--no-ext-diff', `${base}...HEAD`], { cwd, encoding: 'utf8', maxBuffer: 1 << 28 })
    .split('\n').filter(Boolean);
}

function main() {
  const base = process.argv[2];
  let checks = [];
  let skip = [];
  try {
    const map = JSON.parse(fs.readFileSync(path.join(REPO, MAP), 'utf8'));
    checks = map.checks || [];
    if (!base) throw new Error('no base ref given');
    const files = changedFiles(base);
    const result = classify(map, files);
    skip = result.skip;
    for (const file of files) console.error(`${file}: ${result.groupsOf[file].join(', ') || '(no group: run every check)'}`);
    if (files.length === 0) console.error('empty diff: run every check');
  } catch (error) {
    console.error(`path-gates: ${error.message}; running every check`);
    skip = [];
  }
  console.error(`skipping: ${skip.join(' ') || 'nothing'}`);
  process.stdout.write(`${outputs(checks, skip).join('\n')}\n`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
