// What a tutor with only a key can do. An AI program gets the same from `bloodletter mcp --beside`.
import manual from '../../generated/manual.json';
import { checker } from '../checker.svelte.js';
import { ask, desktop } from '../desk.js';
import { learner } from '../learner.svelte.js';
import { link } from '../route.svelte.js';

const text = (description) => ({ type: 'string', description });
const object = (properties) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
const LEVELS = { Unseen: 'not started', Read: 'read, not solved', Helped: 'solved with help', Alone: 'solved alone', Kept: 'remembered' };

/** Runs one of the teaching tools that are written in Blood. */
const inBlood = (name) => (args) => ask('tool', { name, args: JSON.stringify(args) });

async function tryCode({ code }) {
	const { state, report } = await checker.check(code, 'namespace exercise\n\ntest "it compiles" {}\n');
	if (state === 'passed') return 'It compiles, and its tests pass.';
	return `${state === 'refused' ? "It doesn't compile" : 'It compiles, but a test fails'}:\n\n${report}`;
}

const all = [
	{
		name: 'list_concepts',
		description: 'Every lesson with what the learner knows of it, and which one is next.',
		schema: object({}),
		run: () => learner.course.subjects.map((s) => `${s.name}:\n${s.concepts.map((c) => `- ${c.id}: ${c.name} (${LEVELS[c.level]}${learner.partly(c) ? ', but not every exercise' : ''}${learner.due(c.due_day) ? `, ${learner.due(c.due_day).toLowerCase()}` : ''})`).join('\n')}`).join('\n\n') + `\n\nNext: ${learner.course.next || 'nothing, everything is learned'}`
	},
	{
		name: 'read_manual',
		description: `One topic of the manual for Blood ${manual.version}. Read it before you explain something. Topics: ${manual.topics.map((t) => t.id).join(', ')}.`,
		schema: object({ topic: text('The topic, such as ownership') }),
		run({ topic }) {
			const found = manual.topics.find((t) => t.id === topic);
			if (!found) throw Error(`The manual has no topic ${topic}.`);
			return found.text;
		}
	},
	{
		name: 'open_lesson',
		description: 'Opens another lesson on the learner\'s screen. Ask them first.',
		schema: object({ concept: text("The lesson's id from list_concepts") }),
		run({ concept }) {
			const found = learner.concept(concept);
			if (!found) throw Error(`There is no lesson ${concept}.`);
			location.hash = link('learn', concept);
			return `"${found.name}" is open.`;
		}
	},
	{
		name: 'mark_hinted',
		description: "Notes that you told the learner how to fix an exercise they haven't solved yet, so that solving it today counts as solved with help. Call it right after you gave the fix away. A question, or help with reading the compiler's message, isn't a hint.",
		schema: object({ exercise: text("The exercise's id") }),
		async run({ exercise }) {
			const concept = learner.concepts.find((c) => c.exercises.some((e) => e.id === exercise));
			if (!concept) throw Error(`There is no exercise ${exercise}.`);
			await learner.record('hint', concept.id, exercise);
			return 'Noted.';
		}
	},
	{
		name: 'try_code',
		description: "Compiles code that isn't an answer, and runs the `test` blocks in it. Use it to check an example before you show it, or to find out what the compiler says. The code is one file that starts with `namespace exercise`, and can't print or use files, the network or C code.",
		schema: object({ code: text('The whole file, including the namespace line') }),
		run: desktop ? inBlood('try_code') : tryCode
	},
	desktop && {
		name: 'propose_exercise',
		description: 'Checks an exercise you wrote and, if it is sound, adds it to its lesson. The solution must pass the tests. The starting code must fail: with the compiler error you name, or, if you name an empty one, by compiling and failing the tests. All code is in `namespace exercise` and can\'t print or use files, the network or C code. Keep it small, and teach one idea.',
		schema: object({
			concept: text("The lesson's id"), title: text('A short title'), prompt: text('What the learner should do, without giving the answer away'),
			starter: text('The code the learner starts from'), error: text('The name of the compiler error the starting code must produce, such as use_after_move, or empty if it compiles'),
			solution: text('Code that passes'), tests: text("A file that starts with `namespace exercise` and holds `test` blocks, plus any code the learner must not change")
		}),
		run: inBlood('propose_exercise')
	}
].filter(Boolean);

export const tools = {
	list: all,
	/** Never throws: a problem is an answer the tutor can act on. */
	async run(name, args) {
		const tool = all.find((t) => t.name === name);
		if (!tool) return { text: `There is no tool ${name}.`, failed: true };
		const bad = tool.schema.required.find((key) => typeof args?.[key] !== 'string');
		if (bad) return { text: `\`${bad}\` is missing or isn't text.`, failed: true };
		try {
			const answer = await tool.run(args);
			return typeof answer === 'string' ? { text: answer, failed: false } : answer;
		} catch (error) {
			return { text: error.message, failed: true };
		}
	}
};
