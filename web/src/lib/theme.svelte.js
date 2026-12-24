import { kept } from './kept.js';

/** Dark until someone chooses, like blood-lang.org. */
let chosen = $state(kept.get('theme') || 'dark');

export const theme = {
	get dark() { return chosen === 'dark'; },
	toggle() {
		chosen = this.dark ? 'light' : 'dark';
		kept.set('theme', chosen);
	}
};
