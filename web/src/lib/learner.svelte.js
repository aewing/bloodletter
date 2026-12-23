import manual from '../generated/manual.json';
import * as study from './study.js';

const KEY = 'bloodletter.progress';

/** Days since 1970-01-01 in local time. */
const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60_000) / 86_400_000);

/** One learner's progress. Blood decides what each event means; this only keeps the result. */
class Learner {
	#saved = $state(localStorage.getItem(KEY) ?? '');
	#day = $state(today());

	course = $derived(study.course(this.#saved, this.#day));
	concepts = $derived((this.course.subjects ?? []).flatMap((subject) => subject.concepts));

	constructor() {
		addEventListener('storage', (event) => {
			if (event.key === KEY) this.#saved = event.newValue ?? '';
		});
		addEventListener('focus', () => (this.#day = today()));
	}

	concept(id) {
		return this.concepts.find((concept) => concept.id === id);
	}

	/** Notes what happened, and gives the solution after giving up. */
	record(kind, concept, exercise = '') {
		const result = study.record(this.#saved, { kind, concept, exercise }, this.#day, manual.version);
		if (result.error) throw Error(result.error);
		const saved = JSON.stringify(result.progress);
		localStorage.setItem(KEY, saved);
		this.#saved = saved;
		return result.solution;
	}

	/** What a review date means today. */
	due(day) {
		if (!day) return '';
		const wait = day - this.#day;
		return wait <= 0 ? 'Review due' : wait === 1 ? 'Review tomorrow' : `Review in ${wait} days`;
	}
}

export const learner = new Learner();
