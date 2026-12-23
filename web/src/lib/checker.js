/**
 * Asks the real compiler about an answer.
 * @typedef {{ state: 'passed' | 'refused' | 'failed', errors: string[], report: string }} Verdict
 */

/** Whether this copy of the interface can reach a compiler. */
export const available = false;

/** @returns {Promise<Verdict>} */
export async function check(_code, _tests) {
	throw Error('This page has no compiler yet.');
}
