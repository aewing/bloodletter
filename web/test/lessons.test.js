// `tools/web-assets.sh` has to run first.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { errors } from '../src/lib/errors.js';
import { openStudy } from '../src/lib/study-module.js';

test('every compiler error that a lesson names is explained', async () => {
	const { instance } = await WebAssembly.instantiate(readFileSync(new URL('../src/generated/study.wasm', import.meta.url)), {});
	const concepts = openStudy(instance.exports).course('', 1).subjects.flatMap((subject) => subject.concepts);
	assert.ok(concepts.length > 0);
	const named = new Set(concepts.flatMap((concept) => concept.errors));
	assert.deepEqual([...named].sort(), Object.keys(errors).sort());
});
