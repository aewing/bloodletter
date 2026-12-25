// The pages of the manual, for the list, the search and the links from lessons.
import editors from '../../manual/editors.md?raw';
import programs from '../../manual/programs.md?raw';
import manual from '../generated/manual.json';
import { guides } from './guides.js';
import { readPage } from './own-page.js';

/** The name of a function, from how it is called. */
const nameOf = (entry) => entry.call.replace(/<.*>$/, '');

const library = manual.library.map((page) => ({
	kind: 'library', ...page,
	parts: page.entries.map((entry) => ({ id: entry.symbol, name: nameOf(entry), words: `${entry.symbol} ${entry.about}` })),
	text: `${page.about}\n\n${page.entries.map((entry) => `${entry.usage}\n${entry.about}`).join('\n\n')}`
}));

/** `lessons` are those whose readers can read on there. */
const own = [
	{ kind: 'own', id: 'programs', name: 'Making a program', about: 'Commands and settings for programs of your own.', lessons: ['main', 'arguments', 'namespaces', 'packages', 'visibility', 'capabilities'], ...readPage(programs) },
	{ kind: 'own', id: 'editors', name: 'Editors', about: 'Extensions for the editor you use, and packages for your own website.', lessons: [], ...readPage(editors) }
];

const original = manual.topics.filter((topic) => guides[topic.id] !== false).map((topic) => {
	const [name, about] = guides[topic.id] ?? [topic.id, topic.about];
	return { kind: 'guide', id: topic.id, name, about, parts: [], text: topic.text };
});

/** All pages in groups. The pages about the language are made of the lessons, except those about the library. */
export function groupsOf(subjects) {
	const language = subjects.filter((subject) => subject.id !== 'toolbox').map((subject) => ({
		kind: 'language', id: `lessons-${subject.id}`, name: subject.name, about: subject.about, concepts: subject.concepts,
		parts: subject.concepts.map((c) => ({ id: c.id, name: c.name, words: c.idea })),
		text: subject.concepts.map((c) => `## ${c.name}\n\n${c.idea}`).join('\n\n')
	}));
	return [
		{ name: 'Language', about: 'What each lesson explains, to look up later.', pages: language },
		{ name: 'Standard library', about: 'The functions you need most, each with an example.', pages: library },
		{ name: 'Your own programs', about: 'How to write Blood outside this course.', pages: own },
		{ name: "Blood's own guides", about: 'Written by the makers of Blood for experienced developers and AI agents. They are short on explanation.', pages: original }
	];
}

/** The groups with only what matches: the pages, and the parts that say it. */
export function search(groups, words) {
	const wanted = words.trim().toLowerCase();
	if (!wanted) return groups.map((group) => ({ ...group, pages: group.pages.map((page) => ({ ...page, parts: [] })) }));
	const has = (text) => text.toLowerCase().includes(wanted);
	return groups.map((group) => ({
		...group,
		pages: group.pages.flatMap((page) => {
			const named = page.parts.filter((part) => has(part.name));
			const parts = named.length ? named : page.parts.filter((part) => has(part.words));
			return parts.length || has(page.name) || has(page.text) ? [{ ...page, parts }] : [];
		})
	})).filter((group) => group.pages.length);
}

/** Where a lesson's reader can read on. */
export function further(concept) {
	const ours = own.find((p) => p.lessons.includes(concept.id));
	if (ours) return { id: ours.id, name: ours.name };
	const page = library.find((p) => p.lessons.includes(concept.id));
	if (page) return { id: page.id, name: `Standard library: ${page.name}` };
	const guide = original.find((p) => p.id === concept.topic);
	return guide && { id: guide.id, name: `Blood's guide: ${guide.name}` };
}
