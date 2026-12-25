/**
 * A page of ours in `web/manual`, written as Markdown. What comes before the first `## ` introduces it. Each
 * heading starts a part, which the search finds and links lead to.
 */
export function readPage(markdown) {
	const [about, ...parts] = markdown.split(/^## /m);
	return {
		intro: about.trim(),
		parts: parts.map((part) => {
			const [name, ...rest] = part.split('\n');
			return { id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name, words: rest.join('\n').trim() };
		}),
		text: markdown.trim()
	};
}
