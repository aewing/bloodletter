// Every exercise in the compiler that the website uses: its solution must pass and its starting code
// must not. `tools/web-assets.sh` has to run first.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { test } from 'node:test';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { openCompiler } from 'blood-web/node';
import { openStudy } from '../src/lib/study-module.js';

const file = (path) => readFileSync(new URL(path, import.meta.url));

async function study() {
	const { instance } = await WebAssembly.instantiate(file('../src/generated/study.wasm'), {});
	return openStudy(instance.exports);
}

/** Judges an answer as `lib/checker.svelte.js` does. */
async function judge() {
	const { verdict } = await study();
	const blood = await openCompiler();
	return (code, tests) => {
		const { ok, diagnostics, receipt } = blood.check({ 'exercise.blood': code, 'exercise_tests.blood': tests }, { name: 'exercise' });
		return verdict({ ok, diagnostics, receipt });
	};
}

if (isMainThread) {
	const { course, record } = await study();
	const jobs = course('', 1).subjects.flatMap((subject) => subject.concepts.flatMap((concept) => concept.exercises.map((exercise) => {
		const { solution } = record('', { kind: 'gave-up', concept: concept.id, exercise: exercise.id }, 1, '0');
		return { id: exercise.id, tests: exercise.tests, starter: exercise.starter, solution };
	})));
	const lanes = Math.min(4, cpus().length);

	test('the compiler is the version that the course teaches', () => {
		const { blood } = JSON.parse(file('../node_modules/blood-web/package.json'));
		assert.equal(blood.version, JSON.parse(file('../src/generated/manual.json')).version);
	});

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
		const answer = await judge();
		const tests = 'namespace exercise\n\ntest "ends" { assert spin() == 1 }\n';
		const stuck = answer('namespace exercise\n\npub fn spin() -> u64 {\n    let n: u64 = 0\n    while true { n = 0 }\n    n\n}\n', tests);
		assert.equal(stuck.state, 'failed');
		assert.match(stuck.report, /never ends/);
		assert.equal(answer('namespace exercise\n\npub fn spin() -> u64 { 1 }\n', tests).state, 'passed');
	});
} else {
	const answer = await judge();
	parentPort.postMessage(workerData.map(({ id, tests, starter, solution }) => ({ id, starter: answer(starter, tests), solution: answer(solution, tests) })));
}
