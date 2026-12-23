// An AI program on this computer. The desktop app runs it and carries its messages, one JSON value per line.
import { ask } from '../desk.js';

const pause = (ms) => new Promise((done) => setTimeout(done, ms));

/**
 * Starts an agent.
 * @param {{ id?: string, command?: string, args?: string[] }} start
 * @param {{ heard: (message: any) => void, ended: (problem: string) => void }} on
 */
export async function runAgent(start, on) {
	const { run } = await ask('agent-start', start);
	let open = true;
	let since = 0;
	let saying = Promise.resolve();
	let last = Date.now();

	async function listen() {
		while (open) {
			let news;
			try {
				news = await ask(`agent-news/${since}`);
			} catch (error) {
				news = { run, lines: [], running: false, problem: error.message };
			}
			if (!open) return;
			since = news.next ?? since;
			// Until it has started, the news is still about the agent before it.
			if (news.run === run) {
				if (news.lines.length) last = Date.now();
				for (const line of news.lines) {
					let message;
					try { message = JSON.parse(line); } catch { continue; }
					on.heard(message);
				}
				if (!news.running) {
					open = false;
					on.ended(news.problem);
					return;
				}
			}
			await pause(Date.now() - last < 60_000 ? 50 : 500);
		}
	}
	listen();

	return {
		/** Sends messages in the order they were given. */
		say(message) {
			last = Date.now();
			return (saying = saying.catch(() => {}).then(() => ask('agent-say', { line: JSON.stringify(message) })));
		},
		close() {
			if (!open) return;
			open = false;
			ask('agent-stop', {}).catch(() => {});
		}
	};
}

/** JSON-RPC over an agent. `answer` handles what the agent asks, and `noted` what it only tells. */
export async function rpcAgent(start, { answer, noted, ended }) {
	const waiting = new Map();
	let next = 1;
	const agent = await runAgent(start, {
		async heard(message) {
			if (message.method && message.id !== undefined) {
				let reply;
				try {
					const result = await answer(message.method, message.params);
					reply = result === undefined ? { error: { code: -32601, message: `Unknown method: ${message.method}` } } : { result };
				} catch (error) {
					reply = { error: { code: -32603, message: error.message } };
				}
				agent.say({ jsonrpc: '2.0', id: message.id, ...reply });
			} else if (message.method) noted(message.method, message.params);
			else if (waiting.has(message.id)) {
				const { done, failed } = waiting.get(message.id);
				waiting.delete(message.id);
				if (message.error) failed(Object.assign(Error(message.error.message), { code: message.error.code, data: message.error.data }));
				else done(message.result);
			}
		},
		ended(problem) {
			for (const { failed } of waiting.values()) failed(Error(problem));
			waiting.clear();
			ended(problem);
		}
	});
	return {
		call(method, params) {
			const id = next++;
			return new Promise((done, failed) => {
				waiting.set(id, { done, failed });
				agent.say({ jsonrpc: '2.0', id, method, params }).catch(failed);
			});
		},
		tell: (method, params) => agent.say({ jsonrpc: '2.0', method, params }),
		close: () => agent.close()
	};
}
