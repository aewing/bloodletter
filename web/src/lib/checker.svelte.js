import CompilerWorker from '../compiler/worker.js?worker';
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

	#worker;
	#asked = new Map();
	#last = 0;

	/** Fetches the compiler. It stays on this device, so later visits skip the wait. */
	start() {
		if (this.#worker) return;
		this.#worker = new CompilerWorker();
		this.#worker.onmessage = ({ data }) => this.#hear(data);
		this.#worker.onerror = (event) => this.#hear({ broken: event.message || "The compiler didn't start." });
		this.#worker.postMessage({ base: new URL('checker/', document.baseURI).href });
	}

	/** @returns {Promise<Verdict>} */
	check(code, tests) {
		this.start();
		const id = ++this.#last;
		return new Promise((resolve, reject) => {
			this.#asked.set(id, { resolve, reject });
			this.#worker.postMessage({ id, code, tests });
		});
	}

	#hear({ arrived, ready, id, answer, broken }) {
		if (arrived !== undefined) this.arrived = arrived;
		if (ready) this.ready = true;
		if (answer) {
			this.#asked.get(id).resolve(verdict(answer));
			this.#asked.delete(id);
		}
		if (broken) {
			// What a crash leaves behind can't be trusted, so the next check starts afresh.
			this.#worker.terminate();
			this.#worker = undefined;
			this.arrived = 0;
			this.ready = false;
			for (const { reject } of this.#asked.values()) reject(Error(broken));
			this.#asked.clear();
		}
	}
}

export const checker = new Checker();
