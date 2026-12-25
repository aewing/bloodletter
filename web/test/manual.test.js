import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { guides } from '../src/lib/guides.js';
import { readPage } from '../src/lib/own-page.js';
import { openStudy } from '../src/lib/study-module.js';

const manual = JSON.parse(readFileSync(new URL('../src/generated/manual.json', import.meta.url)));
const { instance } = await WebAssembly.instantiate(readFileSync(new URL('../src/generated/study.wasm', import.meta.url)), {});
const concepts = openStudy(instance.exports).course('', 1).subjects.flatMap((subject) => subject.concepts);

test('every guide of this Blood version has a name in the manual', () => {
	assert.deepEqual(manual.topics.map((topic) => topic.id).sort(), Object.keys(guides).sort());
});

test('the pages about the standard library name lessons that exist, and cover every lesson about it', () => {
	const named = manual.library.flatMap((page) => page.lessons);
	for (const id of named) assert.ok(concepts.some((concept) => concept.id === id), `there is no lesson ${id}`);
	for (const concept of concepts) if (concept.topic === 'std') assert.ok(named.includes(concept.id), `no page for ${concept.id}`);
});

test('every function in the manual has a description, an example and its signature', () => {
	for (const entry of manual.library.flatMap((page) => page.entries)) {
		assert.ok(entry.about && entry.usage.startsWith(`${entry.call}(`), entry.symbol);
		assert.ok(entry.example || entry.symbol.startsWith('std.tasks.Task.'), `${entry.symbol} has no example`);
	}
});

for (const name of ['programs', 'editors']) test(`our page about ${name} says something in every part and links safely`, () => {
	const { intro, parts } = readPage(readFileSync(new URL(`../manual/${name}.md`, import.meta.url), 'utf8'));
	assert.ok(parts.length > 4);
	assert.equal(new Set(parts.map((part) => part.id)).size, parts.length);
	for (const { id, words } of [{ id: 'intro', words: intro }, ...parts]) {
		assert.match(id, /^[a-z0-9]+(-[a-z0-9]+)*$/);
		assert.ok(words, id);
		// The desktop app opens only these in the browser.
		for (const [, address] of words.matchAll(/\]\(([^)]*)\)/g)) assert.match(address, /^https:\/\//);
	}
});
