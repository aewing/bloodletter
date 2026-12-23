import { kept } from './kept.js';

const system = matchMedia('(prefers-color-scheme: dark)');

let chosen = $state(kept.get('theme'));
let systemDark = $state(system.matches);
system.addEventListener('change', (event) => (systemDark = event.matches));

export const theme = {
	get dark() { return chosen ? chosen === 'dark' : systemDark; },
	toggle() {
		chosen = this.dark ? 'light' : 'dark';
		kept.set('theme', chosen);
	}
};
