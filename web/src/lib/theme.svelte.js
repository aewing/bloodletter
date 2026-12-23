const KEY = 'bloodletter.theme';
const system = matchMedia('(prefers-color-scheme: dark)');

let chosen = $state(localStorage.getItem(KEY));
let systemDark = $state(system.matches);
system.addEventListener('change', (event) => (systemDark = event.matches));

export const theme = {
	get dark() { return chosen ? chosen === 'dark' : systemDark; },
	toggle() {
		chosen = this.dark ? 'light' : 'dark';
		localStorage.setItem(KEY, chosen);
	}
};
