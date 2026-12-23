import { Blood } from 'blood-web';
import { verdict } from './study.js';

/**
 * What the compiler made of an answer.
 * @typedef {{ state: 'passed' | 'refused' | 'failed' | 'sidestepped', errors: string[], report: string }} Verdict
 */

/** Blood's own compiler, for a page that has no program beside it. */
class Checker {
	/** How much of the compiler has arrived, from 0 to 1. */
	arrived = $state(0);
	ready = $state(false);

	#started = false;
	#blood = new Blood({ onprogress: (part) => (this.arrived = part) });

	/** Fetches the compiler. It stays on this device, so later visits skip the wait. */
	start() {
		if (this.#started) return;
		this.#started = true;
		this.#blood.load().then(() => (this.ready = true), () => this.#afresh());
	}

	/** @returns {Promise<Verdict>} */
	async check(code, tests) {
		this.start();
		const { ok, diagnostics, receipt } = await this.#blood.check({ 'exercise.blood': code, 'exercise_tests.blood': tests }, { name: 'exercise' }).catch((error) => {
			this.#afresh();
			throw error;
		});
		return verdict({ ok, diagnostics, receipt });
	}

	/** After a crash the next check fetches the compiler again. */
	#afresh() {
		this.#started = false;
		this.ready = false;
		this.arrived = 0;
	}
}

export const checker = new Checker();
