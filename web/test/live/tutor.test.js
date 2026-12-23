// The tutor's connection against a real service that works like OpenAI or Claude. Run by hand with
// `npm run test:live`, or by the `tutor` workflow. TUTOR_LIKE is `openai` or `claude`.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as claude from '../../src/lib/tutor/claude-api.js';
import * as openai from '../../src/lib/tutor/openai-api.js';

const { TUTOR_ADDRESS, TUTOR_KEY = '', TUTOR_MODEL, TUTOR_LIKE = 'openai' } = process.env;
const way = { openai, claude }[TUTOR_LIKE];
if (!way) throw Error(`TUTOR_LIKE must be openai or claude, not "${TUTOR_LIKE}".`);
if (!TUTOR_ADDRESS || !TUTOR_MODEL) throw Error('Set TUTOR_ADDRESS and TUTOR_MODEL to the service to test.');

const limit = { timeout: 180_000 };
const setup = { address: TUTOR_ADDRESS.replace(/\/+$/, ''), key: TUTOR_KEY, model: TUTOR_MODEL };

test('the service lists the model', limit, async () => {
	const { models } = await way.list(setup);
	assert.ok(models.some((m) => m.id === TUTOR_MODEL), `it lists ${models.map((m) => m.id).join(', ')}`);
});

test('the tutor uses a tool, answers from it and remembers the talk', limit, async () => {
	// A word the model can't know without the tool.
	const word = `heron${Math.floor(Math.random() * 9000) + 1000}`;
	const topics = [];
	let said = '';
	const tools = {
		list: [{ name: 'read_manual', description: 'One topic of the manual. The only way to know what it says.', schema: { type: 'object', properties: { topic: { type: 'string', description: 'The topic, such as ownership' } }, required: ['topic'], additionalProperties: false } }],
		run: async (name, { topic }) => { topics.push(`${name} ${topic}`); return { text: `The code word of this topic is ${word}.`, failed: false }; }
	};
	const voice = await way.open({ setup, guide: 'You are a tutor. Look things up with your tools before you answer. Answer briefly.', tools, hear: { text: (piece) => (said += piece), step() {} } });
	await voice.ask('Read the manual topic "ownership". What is its code word?');
	assert.deepEqual([...new Set(topics)], ['read_manual ownership']);
	assert.match(said, new RegExp(word));
	const before = topics.length;
	said = '';
	await voice.ask('Say that code word once more, without looking it up again.');
	assert.match(said, new RegExp(word));
	assert.equal(topics.length, before);
});
