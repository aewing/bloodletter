import { bloodLanguageId, monaco } from './monaco.js';
import { theme } from './theme.svelte.js';

/** Colours Blood code that is already on the page, so it can be read before the colours arrive. */
export async function colour(node) {
	const name = theme.dark ? 'bloodletter-dark' : 'bloodletter-light';
	// Monaco writes other spaces than the ones it reads, which matters when the theme changes.
	node.textContent = node.innerText.replaceAll('\u00a0', ' ').trim();
	// Without a theme here, Monaco goes back to its own light one.
	await monaco.editor.colorizeElement(node, { theme: name, mimeType: bloodLanguageId, tabSize: 4 });
}
