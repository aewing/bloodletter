import * as monaco from 'monaco-editor/editor';
import 'monaco-editor/features/register.all';
import EditorWorker from 'monaco-editor/editor/editor.worker?worker';
import { bloodLanguageId, registerBlood } from 'monaco-blood';

globalThis.MonacoEnvironment = { getWorker: () => new EditorWorker() };
registerBlood(monaco);

const dark = { name: 'f2f2f2', keyword: 'ff4258', type: 'b5aca4', string: 'e0cd9a', number: 'e0cd9a', comment: '8f8f8f', delimiter: '8f8f8f' };
const light = { name: '0a0a0a', keyword: 'bd1530', type: '6b5648', string: '7a5a00', number: '7a5a00', comment: '666462', delimiter: '666462' };
/** Monaco's own themes give many kinds of word a colour of their own, so every kind that `monaco-blood` tells apart is here. */
const rules = ({ name, keyword, type, string, number, comment, delimiter }) => Object.entries({
	keyword, 'keyword.flow': keyword, 'keyword.constant': keyword, 'variable.language': keyword,
	type, 'type.primitive': type, enum: type, namespace: type,
	string, 'string.escape': string, 'string.raw': string, 'string.char': string, number, 'number.float': number, 'number.hex': number,
	comment, annotation: comment, delimiter, operator: delimiter,
	function: name, variable: name, 'variable.enummember': name, 'variable.interpolation': name, identifier: name
}).map(([token, foreground]) => ({ token, foreground }));
const brackets = ({ delimiter }) => Object.fromEntries([1, 2, 3, 4, 5, 6].map((depth) => [`editorBracketHighlight.foreground${depth}`, `#${delimiter}`]));
monaco.editor.defineTheme('bloodletter-dark', {
	base: 'vs-dark', inherit: true, rules: rules(dark),
	colors: { ...brackets(dark), 'editor.background': '#131211', 'editor.foreground': '#f2f2f2', 'editorLineNumber.foreground': '#686868', 'editorLineNumber.activeForeground': '#a2a2a2', 'editor.lineHighlightBackground': '#1a1918', 'editor.lineHighlightBorder': '#00000000', 'editor.selectionBackground': '#5a1a28', 'editorCursor.foreground': '#ff4258', 'editorSuggestWidget.background': '#131211', 'editorSuggestWidget.border': '#2c2b2a', 'editorSuggestWidget.foreground': '#f2f2f2', 'editorSuggestWidget.selectedBackground': '#35121b', 'editorSuggestWidget.selectedForeground': '#f2f2f2', 'editorSuggestWidget.highlightForeground': '#ff4258', 'editorSuggestWidget.focusHighlightForeground': '#ff4258' }
});
monaco.editor.defineTheme('bloodletter-light', {
	base: 'vs', inherit: true, rules: rules(light),
	colors: { ...brackets(light), 'editor.background': '#fcfbfa', 'editor.foreground': '#0a0a0a', 'editorLineNumber.foreground': '#8f8c89', 'editorLineNumber.activeForeground': '#5c5a58', 'editor.lineHighlightBackground': '#f1efec', 'editor.lineHighlightBorder': '#00000000', 'editor.selectionBackground': '#f3c3cb', 'editorCursor.foreground': '#bd1530', 'editorSuggestWidget.background': '#fcfbfa', 'editorSuggestWidget.border': '#d5d2ce', 'editorSuggestWidget.foreground': '#0a0a0a', 'editorSuggestWidget.selectedBackground': '#f7d9de', 'editorSuggestWidget.selectedForeground': '#0a0a0a', 'editorSuggestWidget.highlightForeground': '#bd1530', 'editorSuggestWidget.focusHighlightForeground': '#bd1530' }
});

export { bloodLanguageId, monaco };
