<script>
	import { bloodLanguageId, monaco } from '../lib/monaco.js';
	import { theme } from '../lib/theme.svelte.js';

	let { code } = $props();

	/** Colours the text that is already there, so it can be read before the colours arrive. */
	async function colour(node) {
		monaco.editor.setTheme(theme.dark ? 'bloodletter-dark' : 'bloodletter-light');
		await monaco.editor.colorizeElement(node, { mimeType: bloodLanguageId, tabSize: 4 });
	}
</script>

{#key code}<pre {@attach (node) => void colour(node)}>{code.trim()}</pre>{/key}

<style>
	pre { margin: 0 0 22px; padding: 14px 16px; background: var(--panel); border: 1px solid var(--line); border-radius: 8px; font: 12.5px/1.65 var(--code); font-variant-ligatures: none; overflow-x: auto; }
</style>
