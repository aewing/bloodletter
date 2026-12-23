// OpenAI, or any service with the same chat interface, such as Ollama, LM Studio or OpenRouter.

export const HOME = 'https://api.openai.com/v1';
const MAX_STEPS = 24;

const headers = (key) => ({ 'Content-Type': 'application/json', ...(key && { Authorization: `Bearer ${key}` }) });

async function request(url, options) {
	let reply;
	try {
		reply = await fetch(url, options);
	} catch (error) {
		if (options.signal?.aborted) throw error;
		throw Error("The service can't be reached. Check the address and your connection. A program on your own computer may also have to allow this page to use it.");
	}
	if (reply.ok) return reply;
	if (reply.status === 401 || reply.status === 403) throw Error("The service didn't accept the key.");
	if (reply.status === 429) throw Error('The service says it is too many requests for now, or the account has no credit left.');
	const body = await reply.json().catch(() => undefined);
	const said = body?.error?.message ?? body?.message;
	throw Object.assign(Error(said ?? `The service answered with an error (${reply.status}).`), { missing: reply.status === 404 });
}

export async function list({ address, key }) {
	const reply = await request(`${address || HOME}/models`, { headers: headers(key) });
	const { data = [] } = await reply.json();
	const models = data.map((m) => ({ id: m.id, name: m.name ?? m.id }));
	// OpenAI lists everything it has, also what can't chat. Its main models have the plainest names.
	const main = data.filter((m) => /^gpt-[\d.]+$/.test(m.id)).sort((a, b) => (b.created ?? 0) - (a.created ?? 0));
	return { models, best: main[0]?.id ?? models[0]?.id };
}

export async function open({ setup, guide, tools, hear }) {
	const messages = [{ role: 'system', content: guide }];
	let model = setup.model;
	let abort;
	const offered = tools.list.map((t) => ({ type: 'function', function: { name: t.name, description: t.description, parameters: t.schema } }));

	/** One answer, put together from the pieces that arrive. */
	async function send(step) {
		const reply = await request(`${setup.address || HOME}/chat/completions`, {
			method: 'POST', headers: headers(setup.key), signal: abort.signal,
			body: JSON.stringify({ model, messages, tools: offered, stream: true })
		});
		const answer = { role: 'assistant', content: '' };
		const calls = [];
		let ending;
		for await (const event of events(reply.body)) {
			if (event.error) throw Error(event.error.message ?? 'The service stopped with an error.');
			const choice = event.choices?.[0];
			if (!choice) continue;
			ending = choice.finish_reason ?? ending;
			if (choice.delta?.content) {
				answer.content += choice.delta.content;
				hear.text(choice.delta.content, step);
			}
			for (const piece of choice.delta?.tool_calls ?? []) {
				const at = piece.index ?? 0;
				const call = (calls[at] ??= { id: `call_${step}_${at}`, type: 'function', function: { name: '', arguments: '' } });
				if (piece.id) call.id = piece.id;
				if (piece.function?.name) {
					call.function.name += piece.function.name;
					hear.step(call.id, call.function.name, 'in_progress');
				}
				call.function.arguments += piece.function?.arguments ?? '';
			}
		}
		if (calls.length) answer.tool_calls = calls.filter(Boolean);
		return { answer, ending };
	}

	return {
		async ask(text) {
			abort = new AbortController();
			const kept = messages.length;
			messages.push({ role: 'user', content: text });
			try {
				for (let step = 0; step < MAX_STEPS; step++) {
					const { answer, ending } = await send(step);
					if (ending === 'length') throw Error('The answer was too long and was cut off.');
					messages.push(answer);
					if (!answer.tool_calls) return;
					for (const call of answer.tool_calls) {
						let args;
						try { args = JSON.parse(call.function.arguments || '{}'); } catch {}
						const { text: said, failed } = args ? await tools.run(call.function.name, args) : { text: "The arguments aren't valid JSON.", failed: true };
						hear.step(call.id, undefined, failed ? 'failed' : 'completed');
						messages.push({ role: 'tool', tool_call_id: call.id, content: said });
					}
				}
				throw Error('The tutor used its tools too many times without answering.');
			} catch (error) {
				messages.length = kept;
				if (abort.signal.aborted) return;
				throw error;
			}
		},
		stop: () => abort?.abort(),
		choose: async (value) => { model = value; },
		close: () => abort?.abort()
	};
}

/** The JSON values in a stream of server-sent events. */
async function* events(body) {
	const reader = body.pipeThrough(new TextDecoderStream()).getReader();
	let rest = '';
	while (true) {
		const { value, done } = await reader.read();
		if (done) return;
		const lines = (rest + value).split('\n');
		rest = lines.pop();
		for (const line of lines) {
			const data = line.startsWith('data:') && line.slice(5).trim();
			if (data === '[DONE]') return;
			if (data) yield JSON.parse(data);
		}
	}
}
