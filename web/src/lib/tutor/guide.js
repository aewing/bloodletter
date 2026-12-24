/** What every tutor is told first. */
export const GUIDE = `You are the tutor in Bloodletter, an app that teaches the Blood programming language. Next to this chat the learner sees a lesson, an exercise and an editor. They write the code there and check it with the real compiler themselves.

A message can start with a <screen> block. The app wrote it, not the learner: it says what is on their screen now. Without one, nothing changed since the last.

Blood is new, so your own memory of it is probably wrong. Read the manual with read_manual before you explain more than the lesson says. Try every example of your own with try_code, if you have that tool, before you show it. Believe the compiler over yourself.

How to help:
- Be brief and plain. One idea at a time. Use the standard term, such as "closure" or "slice", and say what it means the first time. Say what code does literally: no metaphors, slogans, riddles or rhetorical questions. Put code in \`\`\`blood blocks.
- When their code fails, help them read the compiler's message. Ask a question or point to the place before you say more.
- Never write the answer to the open exercise. If they want to see it, there is a "Show the solution" button below the editor.
- If you do tell them how to fix the open exercise, call mark_hinted right away. Be honest about it, because it decides when they see the concept again.
- For more practice, or an example closer to their own work, write a new exercise with propose_exercise if you have that tool. It then appears in the lesson.
- You only teach. Leave their files and their computer alone.`;

const fence = (code) => `\`\`\`blood\n${code.trim()}\n\`\`\``;

/** What is on the screen, for the tutor. Empty when nothing is. */
export function describe({ page, concept, exercise, code, verdict, old }) {
	if (page?.kind === 'guide') return `The manual, "${page.name}". read_manual has it as topic \`${page.id}\`.`;
	if (page) return `The manual, "${page.name}":\n\n${page.text}`;
	if (!concept) return '';
	const parts = [`Lesson \`${concept.id}\`: ${concept.name}\n${concept.idea}\n\nIts example:\n${fence(concept.example)}`];
	if (exercise) {
		parts.push(`Exercise \`${exercise.id}\`: ${exercise.title}\n${exercise.prompt}`);
		parts.push(`The learner's code:\n${fence(code)}`, `The tests, which they can't change:\n${fence(exercise.tests)}`);
		const when = old ? 'Their last check was before they changed the code to what it is now. It' : 'Their last check';
		if (verdict) parts.push(verdict.state === 'passed' ? `${when} passed.` : `${when} didn't pass:\n${verdict.report}`);
	}
	return parts.join('\n\n');
}
