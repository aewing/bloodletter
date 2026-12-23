// Every exercise in the compiler that the website uses: its solution must pass and its starting code
// must not. `tools/checker.sh` and `tools/web-assets.sh` have to run first.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { test } from 'node:test';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { gunzipSync } from 'node:zlib';
import { Compiler } from '../src/compiler/module.js';
import { openStudy } from '../src/lib/study-module.js';

const file = (path) => readFileSync(new URL(path, import.meta.url));

async function study() {
	const { instance } = await WebAssembly.instantiate(file('../src/generated/study.wasm'), {});
	return openStudy(instance.exports);
}

async function compiler() {
	const files = JSON.parse(file('../src/generated/checker.json'));
	const read = ({ name }) => new Uint8Array(gunzipSync(file(`../public/checker/${name}`)));
	return Compiler.open(read(files.module), files.library.map((entry) => [entry.path, read(entry)]));
}

if (isMainThread) {
	const { course, record } = await study();
	const jobs = course('', 1).subjects.flatMap((subject) => subject.concepts.flatMap((concept) => concept.exercises.map((exercise) => {
		const { solution } = record('', { kind: 'gave-up', concept: concept.id, exercise: exercise.id }, 1, '0');
		return { id: exercise.id, tests: exercise.tests, starter: exercise.starter, solution };
	})));
	const lanes = Math.min(4, cpus().length);

	test('the course has exercises', () => assert.ok(jobs.length > 50));

	// Node runs these tests one after another, so the work starts before them.
	const work = Array.from({ length: lanes }, (_, lane) => {
		const mine = jobs.filter((_, n) => n % lanes === lane);
		const results = new Promise((done, failed) => new Worker(new URL(import.meta.url), { workerData: mine }).once('message', done).once('error', failed));
		results.catch(() => {});
		return { mine, results };
	});
	for (const [lane, { mine, results: coming }] of work.entries()) test(`exercises, part ${lane + 1}`, async () => {
		const results = await coming;
		assert.equal(results.length, mine.length);
		for (const { id, starter, solution } of results) {
			assert.equal(solution.state, 'passed', `${id}: the solution fails: ${solution.report}`);
			assert.notEqual(starter.state, 'passed', `${id}: the starting code passes`);
			assert.ok(starter.report && (starter.state === 'failed' || starter.errors.length), `${id}: the refusal says nothing`);
		}
	});

	test('code that never ends is stopped, and the compiler goes on', async () => {
		const { verdict } = await study();
		const blood = await compiler();
		const tests = 'namespace exercise\n\ntest "ends" { assert spin() == 1 }\n';
		const stuck = verdict(blood.judge('namespace exercise\n\npub fn spin() -> u64 {\n    let n: u64 = 0\n    while true { n = 0 }\n    n\n}\n', tests));
		assert.equal(stuck.state, 'failed');
		assert.match(stuck.report, /never ends/);
		assert.equal(verdict(blood.judge('namespace exercise\n\npub fn spin() -> u64 { 1 }\n', tests)).state, 'passed');
	});
} else {
	const { verdict } = await study();
	const blood = await compiler();
	const judge = (code, tests) => verdict(blood.judge(code, tests));
	parentPort.postMessage(workerData.map(({ id, tests, starter, solution }) => ({ id, starter: judge(starter, tests), solution: judge(solution, tests) })));
}
