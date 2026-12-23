<script>
	import { colour } from '../lib/colour.js';

	let { code } = $props();
</script>

{#key code}<pre {@attach (node) => void colour(node)}>{code.trim()}</pre>{/key}

<style>
	pre { margin: 0 0 22px; padding: 14px 16px; background: var(--panel); border: 1px solid var(--line); border-radius: 8px; font: 12.5px/1.65 var(--code); font-variant-ligatures: none; overflow-x: auto; }
</style>
