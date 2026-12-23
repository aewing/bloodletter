// The tutor's connections for a key, against a small service that answers as Claude's and OpenAI's do.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { after, before, beforeEach, test } from 'node:test';
import * as claude from '../src/lib/tutor/claude-api.js';
import * as openai from '../src/lib/tutor/openai-api.js';

const KEY = 'a-test-key';
let server;
let address;
/** What the service was asked, and the replies it still has to give. */
let asked = [];
let replies = [];

before(async () => {
	server = createServer(async (request, response) => {
		const body = await new Response(request).text();
		const { method, url, headers } = request;
		asked.push({ method, url, headers, body: body && JSON.parse(body) });
		if (headers['x-api-key'] !== KEY && headers.authorization !== `Bearer ${KEY}`) return json(response, 401, { error: { message: 'bad key' } });
		const reply = replies.shift() ?? { status: 404, body: { error: { message: 'nothing here' } } };
		if (!reply.events) return json(response, reply.status ?? 200, reply.body);
		response.writeHead(200, { 'content-type': 'text/event-stream' });
		for (const event of reply.events) response.write(`${event.type ? `event: ${event.type}\n` : ''}data: ${typeof event === 'string' ? event : JSON.stringify(event)}\n\n`);
		if (!reply.hangs) response.end();
	});
	await new Promise((done) => server.listen(0, '127.0.0.1', done));
	address = `http://127.0.0.1:${server.address().port}`;
});
after(() => {
	server.closeAllConnections();
	server.close();
});
beforeEach(() => {
	asked = [];
	replies = [];
});

function json(response, status, body) {
	response.writeHead(status, { 'content-type': 'application/json' });
	response.end(JSON.stringify(body));
}

const tools = {
	list: [{ name: 'read_manual', description: 'Reads a topic', schema: { type: 'object', properties: { topic: { type: 'string' } }, required: ['topic'] } }],
	run: async (name, { topic }) => (topic === 'ownership' ? { text: `${name}: values move`, failed: false } : { text: 'no such topic', failed: true })
};

/** Opens a connection and notes what it shows the learner. */
async function connect(way, key = KEY) {
	const shown = { text: '', steps: [] };
	const hear = { text: (piece) => (shown.text += piece), step: (_, name, state) => shown.steps.push(name ? `${name} ${state}` : state) };
	const voice = await way.open({ setup: { address, key, model: 'small-1' }, guide: 'Teach.', tools, hear });
	return { voice, shown };
}

const says = {
	claude(text) {
		return { events: [...claudeStart(), { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } }, ...text.split(/(?= )/).map((piece) => ({ type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: piece } })), { type: 'content_block_stop', index: 0 }, ...claudeEnd('end_turn')] };
	},
	openai(text) {
		return { events: [...text.split(/(?= )/).map((content) => ({ choices: [{ delta: { content } }] })), { choices: [{ delta: {}, finish_reason: 'stop' }] }, '[DONE]'] };
	}
};
const claudeStart = () => [{ type: 'message_start', message: { id: 'm', type: 'message', role: 'assistant', model: 'small-1', content: [], stop_reason: null, usage: { input_tokens: 1, output_tokens: 1 } } }];
const claudeEnd = (stop_reason) => [{ type: 'message_delta', delta: { stop_reason, stop_sequence: null }, usage: { output_tokens: 2 } }, { type: 'message_stop' }];

const uses = {
	claude(topic) {
		return { events: [...claudeStart(), { type: 'content_block_start', index: 0, content_block: { type: 'tool_use', id: 'call-1', name: 'read_manual', input: {} } }, { type: 'content_block_delta', index: 0, delta: { type: 'input_json_delta', partial_json: '{"topic":' } }, { type: 'content_block_delta', index: 0, delta: { type: 'input_json_delta', partial_json: `"${topic}"}` } }, { type: 'content_block_stop', index: 0 }, ...claudeEnd('tool_use')] };
	},
	openai(topic) {
		const piece = (call) => ({ choices: [{ delta: { tool_calls: [{ index: 0, ...call }] } }] });
		return { events: [piece({ id: 'call-1', type: 'function', function: { name: 'read_manual', arguments: '' } }), piece({ function: { arguments: '{"topic":' } }), piece({ function: { arguments: `"${topic}"}` } }), { choices: [{ delta: {}, finish_reason: 'tool_calls' }] }, '[DONE]'] };
	}
};

for (const [name, way] of Object.entries({ claude, openai })) {
	test(`${name}: an answer arrives piece by piece, and the next question carries it`, async () => {
		const { voice, shown } = await connect(way);
		replies = [says[name]('Values move once.'), says[name]('Yes.')];
		await voice.ask('What moves?');
		assert.equal(shown.text, 'Values move once.');
		await voice.ask('Always?');
		const { messages } = asked[1].body;
		assert.deepEqual(messages.filter((m) => m.role !== 'system').map((m) => m.role), ['user', 'assistant', 'user']);
		assert.match(JSON.stringify(messages), /Values move once\./);
	});

	test(`${name}: a tool runs, and its answer goes back`, async () => {
		const { voice, shown } = await connect(way);
		replies = [uses[name]('ownership'), says[name]('Done.')];
		await voice.ask('Look it up');
		assert.deepEqual(shown.steps, ['read_manual in_progress', 'completed']);
		assert.match(JSON.stringify(asked[1].body.messages.at(-1)), /read_manual: values move/);
		assert.equal(shown.text, 'Done.');
	});

	test(`${name}: a tool that fails says so`, async () => {
		const { voice, shown } = await connect(way);
		replies = [uses[name]('ghosts'), says[name]('There is none.')];
		await voice.ask('Look it up');
		assert.deepEqual(shown.steps, ['read_manual in_progress', 'failed']);
		assert.match(JSON.stringify(asked[1].body.messages.at(-1)), /no such topic/);
	});

	test(`${name}: a refused key is named as the problem`, async () => {
		const { voice } = await connect(way, 'wrong');
		await assert.rejects(voice.ask('Hello'), /didn't accept the key/);
		await assert.rejects(way.list({ address, key: 'wrong' }), /didn't accept the key/);
	});

	test(`${name}: a failed question leaves the conversation`, async () => {
		const { voice } = await connect(way);
		replies = [{ status: 400, body: { type: 'error', error: { type: 'invalid_request_error', message: 'the model is asleep' } } }, says[name]('Hello.')];
		await assert.rejects(voice.ask('Lost question'), /the model is asleep/);
		await voice.ask('Again');
		assert.doesNotMatch(JSON.stringify(asked.at(-1).body.messages), /Lost question/);
	});

	test(`${name}: stopping ends an answer without an error`, async () => {
		const { voice, shown } = await connect(way);
		const { events } = says[name]('One two three.');
		replies = [{ events: events.slice(0, name === 'claude' ? 3 : 1), hangs: true }];
		const answer = voice.ask('Count');
		while (!shown.text) await new Promise((done) => setTimeout(done, 5));
		voice.stop();
		await answer;
		assert.equal(shown.text, 'One');
	});

	test(`${name}: a service that can't be reached is named as the problem`, async () => {
		await assert.rejects(way.list({ address: 'http://127.0.0.1:9', key: KEY }), /can't be reached/);
	});

	test(`${name}: a service without a list of models is told apart`, async () => {
		await assert.rejects(way.list({ address, key: KEY }), (error) => error.missing === true);
	});
}

test("another service gets none of what only Claude's own takes", async () => {
	const { voice } = await connect(claude);
	replies = [says.claude('Hi.')];
	await voice.ask('Hi');
	const { body, url } = asked[0];
	assert.equal(url, '/v1/messages');
	assert.ok(!('fallbacks' in body) && !('cache_control' in body) && !('betas' in body));
});

/** OpenAI itself: its own address, answered by the service here. */
async function ownOpenai() {
	const real = globalThis.fetch;
	globalThis.fetch = (url, options) => real(String(url).replace(openai.HOME, address), options);
	const { voice, shown } = await connect({ open: (o) => openai.open({ ...o, setup: { ...o.setup, address: '' } }) });
	return { voice, shown, done: () => { globalThis.fetch = real; } };
}
const responds = (item, ...deltas) => ({ events: [
	{ type: 'response.created', response: {} },
	{ type: 'response.output_item.added', output_index: 0, item: { ...item, arguments: '', status: 'in_progress' } },
	...deltas.map((delta) => ({ type: 'response.output_text.delta', item_id: item.id, delta })),
	{ type: 'response.output_item.done', output_index: 0, item },
	{ type: 'response.completed', response: { status: 'completed' } }
] });

test('OpenAI itself: a tool runs, nothing is stored there, and the thinking goes back with the answer', async () => {
	const { voice, shown, done } = await ownOpenai();
	try {
		const thought = { type: 'reasoning', id: 'r1', summary: [], encrypted_content: 'sealed' };
		const call = { type: 'function_call', id: 'f1', call_id: 'call-1', name: 'read_manual', arguments: '{"topic":"ownership"}' };
		const first = responds(call);
		first.events.splice(1, 0, { type: 'response.output_item.done', output_index: 0, item: thought });
		replies = [first, responds({ type: 'message', id: 'm1', role: 'assistant', content: [{ type: 'output_text', text: 'Values move.' }] }, 'Values', ' move.')];
		await voice.ask('Look it up');
		assert.deepEqual(asked.map((a) => a.url), ['/responses', '/responses']);
		assert.equal(asked[0].body.store, false);
		assert.deepEqual(asked[1].body.input.map((i) => i.type ?? i.role), ['user', 'reasoning', 'function_call', 'function_call_output']);
		assert.deepEqual(asked[1].body.input.at(-1), { type: 'function_call_output', call_id: 'call-1', output: 'read_manual: values move' });
		assert.deepEqual(shown, { text: 'Values move.', steps: ['read_manual in_progress', 'completed'] });
	} finally { done(); }
});

test('OpenAI itself: an answer that fails, is cut off or just ends is a problem', async () => {
	const { voice, done } = await ownOpenai();
	try {
		replies = [
			{ events: [{ type: 'response.failed', response: { error: { message: 'the model fell over' } } }] },
			{ events: [{ type: 'response.incomplete', response: { incomplete_details: { reason: 'max_output_tokens' } } }] },
			{ events: [{ type: 'error', message: 'overloaded' }] },
			{ events: [{ type: 'response.output_text.delta', item_id: 'm', delta: 'Val' }] }
		];
		for (const problem of [/fell over/, /too long/, /overloaded/, /stopped before/]) await assert.rejects(voice.ask('Hi'), problem);
	} finally { done(); }
});

test('the newest main model comes first at OpenAI', async () => {
	replies = [{ body: { data: [{ id: 'sound-1', created: 9 }, { id: 'gpt-5', created: 1 }, { id: 'gpt-6.1', created: 3 }, { id: 'gpt-6.1-mini', created: 4 }] } }];
	assert.equal((await openai.list({ address, key: KEY })).best, 'gpt-6.1');
});

test('at OpenAI the highest version wins, and models for one trade are left out', async () => {
	const ids = ['gpt-5.5', 'gpt-6-luna', 'gpt-6.3-astra', 'gpt-6.2-sol', 'gpt-6.3-astra-law', 'gpt-6.4-cyber', 'gpt-6.2-astra'];
	replies = [{ body: { data: ids.map((id, created) => ({ id, created })) } }];
	assert.equal((await openai.list({ address, key: KEY })).best, 'gpt-6.3-astra');
});
