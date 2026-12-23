<script>
	import { bloodLanguageId, monaco } from '../lib/monaco.js';
	import { theme } from '../lib/theme.svelte.js';

	let { value = $bindable(''), readonly = false, label, onsubmit } = $props();

	/** Attached once; `value` is read and written through the editor after that. */
	function editor(node) {
		const view = monaco.editor.create(node, {
			value, readOnly: readonly, language: bloodLanguageId, ariaLabel: label,
			automaticLayout: true, minimap: { enabled: false }, scrollBeyondLastLine: false, padding: { top: 14, bottom: 14 },
			fontFamily: "'JetBrains Mono Variable', ui-monospace, monospace", fontSize: 14, lineHeight: 22, fontLigatures: false,
			lineNumbersMinChars: 3, overviewRulerLanes: 0, renderLineHighlight: readonly ? 'none' : 'line', tabSize: 4, wordWrap: 'on',
			scrollbar: { alwaysConsumeMouseWheel: false }
		});
		document.fonts.ready.then(() => monaco.editor.remeasureFonts());
		view.onDidChangeModelContent(() => (value = view.getValue()));
		view.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => onsubmit?.());
		$effect(() => {
			if (value !== view.getValue()) view.setValue(value);
		});
		$effect(() => monaco.editor.setTheme(theme.dark ? 'bloodletter-dark' : 'bloodletter-light'));
		return () => {
			view.getModel()?.dispose();
			view.dispose();
		};
	}
</script>

<div class="editor" {@attach editor}></div>

<style>
	.editor { height: 100%; min-height: 0; }
</style>
