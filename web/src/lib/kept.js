// Small things to remember by name, such as the theme and unfinished answers.
import { ask, desktop } from './desk.js';

const PREFIX = 'bloodletter.';
const notes = desktop ? new Map(Object.entries(await ask('kept'))) : undefined;
const waiting = new Map();

function send(name) {
	clearTimeout(waiting.get(name));
	waiting.delete(name);
	ask('keep', { name, text: notes.get(name) }).catch(console.error);
}

addEventListener('pagehide', () => [...waiting.keys()].forEach(send));

export const kept = {
	get: (name) => (notes ? notes.get(name) : localStorage.getItem(PREFIX + name)) ?? '',
	/** An empty `text` forgets `name`. */
	set(name, text) {
		if (this.get(name) === text) return;
		if (notes) {
			notes.set(name, text);
			clearTimeout(waiting.get(name));
			waiting.set(name, setTimeout(send, 300, name));
		} else if (text) localStorage.setItem(PREFIX + name, text);
		else localStorage.removeItem(PREFIX + name);
	}
};
