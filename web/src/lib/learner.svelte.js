import manual from '../generated/manual.json';
import { checker } from './checker.svelte.js';
import { ask, desktop } from './desk.js';
import { kept } from './kept.js';
import * as study from './study.js';

const KEY = 'bloodletter.progress';

/** Days since 1970-01-01 in local time. */
const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60_000) / 86_400_000);

const opened = desktop ? await ask('course') : undefined;

/** One learner's progress. Blood decides what each event means; this only keeps the result. */
class Learner {
	#saved = $state(kept.get('progress'));
	#day = $state(today());
	/** What the desktop app last answered. The website works it out from `#saved` instead. */
	#told = $state.raw(opened);

	course = $derived(this.#told ?? study.course(this.#saved, this.#day));
	concepts = $derived((this.course.subjects ?? []).flatMap((subject) => subject.concepts));

	/** How much of the compiler is still on its way, in words. Empty once it can check. */
	waiting = $derived(desktop || checker.ready ? '' : checker.arrived < 1 ? `Getting the compiler, ${Math.floor(checker.arrived * 100)}%` : 'Starting the compiler');

	/** Whether someone has just arrived and done nothing yet. */
	fresh = $derived(this.concepts.every((concept) => concept.level === 'Unseen'));

	constructor() {
		addEventListener('storage', (event) => {
			if (event.key === KEY) this.#saved = event.newValue ?? '';
		});
		addEventListener('focus', () => this.refresh());
	}

	/** Reads the progress again after someone else may have changed it. */
	async refresh() {
		this.#day = today();
		if (desktop) this.#told = await ask('course');
	}

	concept(id) {
		return this.concepts.find((concept) => concept.id === id);
	}

	/** Notes what happened, and gives the solution after giving up. */
	async record(kind, concept, exercise = '') {
		if (desktop) {
			const { solution, course } = await ask('event', { kind, concept, exercise });
			this.#told = course;
			return solution;
		}
		const result = study.record(this.#saved, { kind, concept, exercise }, this.#day, manual.version);
		if (result.error) throw Error(result.error);
		this.#saved = JSON.stringify(result.progress);
		kept.set('progress', this.#saved);
		return result.solution;
	}

	/** Gets the compiler ready for an exercise. On a connection that counts bytes, only a check does. */
	prepare() {
		if (!desktop && !navigator.connection?.saveData) checker.start();
	}

	/** Has the real compiler judge an answer, and notes a pass. */
	async submit(concept, exercise, code) {
		if (desktop) {
			const { course, ...verdict } = await ask('check', { concept, exercise: exercise.id, code });
			this.#told = course;
			return verdict;
		}
		const verdict = await checker.check(code, exercise.tests);
		if (verdict.state !== 'passed') return verdict;
		const report = study.sidestepped(exercise.id, code);
		if (report) return { state: 'sidestepped', errors: [], report };
		await this.record('solved', concept, exercise.id);
		return verdict;
	}

	/** Whether someone solved an exercise alone, but not yet all that the lesson has. */
	partly(concept) {
		return concept.left > 0 && (concept.level === 'Alone' || concept.level === 'Kept');
	}

	/** What a review date means today. */
	due(day) {
		if (!day) return '';
		const wait = day - this.#day;
		return wait <= 0 ? 'Review due' : wait === 1 ? 'Review tomorrow' : `Review in ${wait} days`;
	}
}

export const learner = new Learner();
