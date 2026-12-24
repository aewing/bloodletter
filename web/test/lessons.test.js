// `tools/web-assets.sh` has to run first.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { errors } from '../src/lib/errors.js';
import { describe } from '../src/lib/tutor/guide.js';
import { openStudy } from '../src/lib/study-module.js';

test('short code in a text stays in one piece, and longer code may break', async () => {
	const { instance } = await WebAssembly.instantiate(readFileSync(new URL('../src/generated/study.wasm', import.meta.url)), {});
	const { html } = openStudy(instance.exports);
	assert.match(html('after `->`.'), /<code class="whole">-&gt;<\/code>/);
	assert.match(html('`layer At(h: u64): Clock`'), /<code>layer/);
});

test('the tutor learns that the last answer is about older code', () => {
	const screen = { concept: { id: 'a', name: 'A', idea: '', example: '' }, exercise: { id: 'a-1', title: '', prompt: '', tests: '' }, code: '', verdict: { state: 'refused', report: 'type_mismatch' } };
	assert.match(describe(screen), /Their last check didn't pass:\ntype_mismatch/);
	assert.match(describe({ ...screen, old: true }), /before they changed the code/);
});

test('every compiler error that a lesson names is explained', async () => {
	const { instance } = await WebAssembly.instantiate(readFileSync(new URL('../src/generated/study.wasm', import.meta.url)), {});
	const concepts = openStudy(instance.exports).course('', 1).subjects.flatMap((subject) => subject.concepts);
	assert.ok(concepts.length > 0);
	const named = new Set(concepts.flatMap((concept) => concept.errors));
	assert.deepEqual([...named].sort(), Object.keys(errors).sort());
});
