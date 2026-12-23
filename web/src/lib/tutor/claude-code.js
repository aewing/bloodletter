// Claude Code, started by the desktop app with nothing but our teaching tools: it can't touch files or
// run commands, and it reads none of the learner's settings.
import { runAgent } from './agent.js';

const args = (tools, guide) => [
	'--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose', '--include-partial-messages',
	'--tools', '', '--strict-mcp-config',
	'--mcp-config', JSON.stringify({ mcpServers: { [tools.name]: { command: tools.command, args: tools.args, env: Object.fromEntries(tools.env.map((e) => [e.name, e.value])) } } }),
	'--allowedTools', `mcp__${tools.name}`,
	'--setting-sources', '', '--disable-slash-commands', '--no-session-persistence',
	'--system-prompt', guide
];

export async function open({ start, tools, guide, hear }) {
	let turn;
	let part = 0;
	let said = false;
	let stopping = false;

	const agent = await runAgent({ ...start, args: args(tools, guide) }, {
		heard(message) {
			if (message.type === 'stream_event') {
				const { type, content_block: block, delta } = message.event;
				if (type === 'content_block_start') {
					part += 1;
					if (block.type === 'tool_use') hear.step(block.id, block.name, 'in_progress');
				}
				if (type === 'content_block_delta' && delta.type === 'text_delta') {
					said = true;
					hear.text(delta.text, part);
				}
			}
			if (message.type === 'user' && Array.isArray(message.message.content)) {
				for (const block of message.message.content) {
					if (block.type === 'tool_result') hear.step(block.tool_use_id, undefined, block.is_error ? 'failed' : 'completed');
				}
			}
			if (message.type === 'result' && turn) {
				const { done, failed } = turn;
				turn = undefined;
				if (stopping || (!message.is_error && message.subtype === 'success')) {
					// Some answers come only at the end.
					if (!said && !stopping && message.result) hear.text(message.result, part);
					done();
				} else failed(Error(explain(message.result || message.errors?.join('\n'))));
			}
		},
		ended(problem) {
			turn?.failed(Error(problem));
			turn = undefined;
			hear.ended(problem);
		}
	});

	return {
		ask(text) {
			said = stopping = false;
			return new Promise((done, failed) => {
				turn = { done, failed };
				agent.say({ type: 'user', message: { role: 'user', content: [{ type: 'text', text }] } }).catch(failed);
			});
		},
		stop() {
			stopping = true;
			agent.say({ type: 'control_request', request_id: crypto.randomUUID(), request: { subtype: 'interrupt' } });
		},
		close: () => agent.close()
	};
}

function explain(text) {
	if (!text) return 'Claude Code stopped before it was done.';
	if (/\/login|not logged in|authenticat/i.test(text)) return "Claude Code isn't signed in. Open Claude Code and sign in, then try again.";
	return text;
}
