import * as monaco from 'monaco-editor/editor';
import 'monaco-editor/features/register.all';
import EditorWorker from 'monaco-editor/editor/editor.worker?worker';
import { bloodLanguageId, registerBlood } from 'monaco-blood';

globalThis.MonacoEnvironment = { getWorker: () => new EditorWorker() };
registerBlood(monaco);

const dark = { keyword: 'f07178', type: 'e9b872', string: 'a5c98b', number: 'd8a0c0', comment: '9a8780' };
const light = { keyword: 'a3141b', type: '7a4a00', string: '3b6a2c', number: '7d2f63', comment: '74625b' };
/** The base themes give words such as `return` a colour of their own, so they are listed too. */
const rules = (colours) => Object.entries({ ...colours, 'keyword.flow': colours.keyword, annotation: colours.comment }).map(([token, foreground]) => ({ token, foreground }));
monaco.editor.defineTheme('bloodletter-dark', {
	base: 'vs-dark', inherit: true, rules: rules(dark),
	colors: { 'editor.background': '#1b1414', 'editor.foreground': '#f2e8e1', 'editorLineNumber.foreground': '#5f4c48', 'editorLineNumber.activeForeground': '#ab9790', 'editor.lineHighlightBackground': '#231a1a', 'editor.lineHighlightBorder': '#00000000', 'editor.selectionBackground': '#5a2525', 'editorCursor.foreground': '#ef4a4a' }
});
monaco.editor.defineTheme('bloodletter-light', {
	base: 'vs', inherit: true, rules: rules(light),
	colors: { 'editor.background': '#fffcf8', 'editor.foreground': '#231817', 'editorLineNumber.foreground': '#c0aea4', 'editorLineNumber.activeForeground': '#705d57', 'editor.lineHighlightBackground': '#f8f1ea', 'editor.lineHighlightBorder': '#00000000', 'editor.selectionBackground': '#f0cfc8', 'editorCursor.foreground': '#b0151c' }
});

export { bloodLanguageId, monaco };
