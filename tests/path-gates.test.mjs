// The CI path map and its classifier (.github/path-gates.json, .github/scripts/path-gates.mjs; skill
// ci-gates, DD fhtd): which files may skip which CI steps, and that every tracked file has a group.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { changedFiles, classify, globToRegExp, outputs } from '../.github/scripts/path-gates.mjs';

const REPO = fileURLToPath(new URL('..', import.meta.url));
const MAP = JSON.parse(readFileSync(new URL('../.github/path-gates.json', import.meta.url), 'utf8'));
const tracked = execFileSync('git', ['ls-files'], { cwd: REPO, encoding: 'utf8' }).split('\n').filter(Boolean);
const skip = (files) => classify(MAP, files).skip;

test('every tracked file belongs to a group', () => {
	const { groupsOf } = classify(MAP, tracked);
	const none = tracked.filter((file) => groupsOf[file].length === 0);
	assert.deepEqual(none, [], 'add these files to a group in .github/path-gates.json');
});

test('every glob matches a tracked file and every skip names a check', () => {
	for (const group of MAP.groups) {
		for (const glob of group.paths) assert.ok(tracked.some((file) => globToRegExp(glob).test(file)), `${glob} matches a tracked file`);
		for (const check of group.skip) assert.ok(MAP.checks.includes(check), `${group.name}: unknown check ${check}`);
	}
});

test('agent files skip every step', () => {
	assert.deepEqual(skip(['AGENTS.md', 'skill-forge.json', 'design/og-image.svg']), MAP.checks);
});

test('a README change still builds and guards, since the guard reads it', () => {
	assert.deepEqual(skip(['README.md']), ['check', 'test']);
	assert.deepEqual(skip(['README.md', 'AGENTS.md']), ['check', 'test']);
});

test('a page, the workflow, the map or a file in no group runs every step', () => {
	assert.deepEqual(skip(['README.md', 'src/routes/+page.svelte']), []);
	assert.deepEqual(skip(['.github/workflows/ci.yml']), []);
	assert.deepEqual(skip(['.github/path-gates.json']), []);
	assert.deepEqual(skip(['AGENTS.md', 'new-top-level-file.txt']), []);
	assert.deepEqual(skip([]), []);
});

test('outputs mark each check run or skipped', () => {
	assert.deepEqual(outputs(['check', 'test'], ['test']), ['check=true', 'test=false']);
});

test('a moved file is listed under its old and new path', () => {
	const dir = mkdtempSync(join(tmpdir(), 'site-path-gates-'));
	const git = (...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd: dir, encoding: 'utf8' });
	git('init', '-q', '-b', 'main');
	mkdirSync(join(dir, 'src'));
	writeFileSync(join(dir, 'src/x.js'), 'export const x = 1;\n'.repeat(20));
	git('add', '.');
	git('commit', '-q', '-m', 'base');
	mkdirSync(join(dir, 'design'));
	git('mv', 'src/x.js', 'design/x.js');
	git('commit', '-q', '-m', 'move');
	const files = changedFiles('HEAD~1', dir);
	assert.deepEqual(files.sort(), ['design/x.js', 'src/x.js']);
	assert.deepEqual(skip(files), []);
});

test('a group that skips install skips every step, since they all need it', () => {
	for (const group of MAP.groups.filter((g) => g.skip.includes('install'))) {
		assert.deepEqual([...group.skip].sort(), [...MAP.checks].sort(), group.name);
	}
});
