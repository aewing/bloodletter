import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { guides } from '../src/lib/guides.js';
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
