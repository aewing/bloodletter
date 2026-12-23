// OpenAI, or any service with the same chat interface, such as Ollama, LM Studio or OpenRouter.
// OpenAI itself is asked through its Responses interface, which its newer models are made for. The other
// services all have the older chat interface.

export const HOME = 'https://api.openai.com/v1';
const MAX_STEPS = 24;
const GENERAL = /^gpt-(\d+(?:\.\d+)?)(?:-(?:astra|sol|terra|luna))?$/;

const STOPPED = 'The service stopped before it was done.';
const CUT = 'The answer was too long and was cut off.';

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
	// OpenAI lists everything it has, also what can't chat or is made for one trade. The highest version
	// with a general name is its best, and of those the newest.
	const main = data.map((m) => ({ ...m, version: GENERAL.exec(m.id)?.[1] })).filter((m) => m.version)
		.sort((a, b) => b.version.localeCompare(a.version, 'en', { numeric: true }) || (b.created ?? 0) - (a.created ?? 0));
	return { models, best: main[0]?.id ?? models[0]?.id };
}

/** The chat interface. It takes the whole conversation with every question. */
function chat({ url, key, guide, tools, hear }) {
	const offered = tools.map((t) => ({ type: 'function', function: { name: t.name, description: t.description, parameters: t.schema } }));
	return {
		said: (text) => ({ role: 'user', content: text }),
		result: (call, text) => ({ role: 'tool', tool_call_id: call.id, content: text }),
		async send({ model, items, step, signal }) {
			const reply = await request(`${url}/chat/completions`, {
				method: 'POST', headers: headers(key), signal,
				body: JSON.stringify({ model, messages: [{ role: 'system', content: guide }, ...items], tools: offered, stream: true })
			});
			const answer = { role: 'assistant', content: '' };
			const pieces = [];
			let ending;
			for await (const event of events(reply.body)) {
				if (event.error) throw Error(event.error.message ?? STOPPED);
				const choice = event.choices?.[0];
				if (!choice) continue;
				ending = choice.finish_reason ?? ending;
				if (choice.delta?.content) {
					answer.content += choice.delta.content;
					hear.text(choice.delta.content, step);
				}
				for (const piece of choice.delta?.tool_calls ?? []) {
					const at = piece.index ?? 0;
					const call = (pieces[at] ??= { id: `call_${step}_${at}`, type: 'function', function: { name: '', arguments: '' } });
					if (piece.id) call.id = piece.id;
					if (piece.function?.name) {
						call.function.name += piece.function.name;
						hear.step(call.id, call.function.name, 'in_progress');
					}
					call.function.arguments += piece.function?.arguments ?? '';
				}
			}
			if (ending === 'length') throw Error(CUT);
			const asked = pieces.filter(Boolean);
			if (asked.length) answer.tool_calls = asked;
			return { made: [answer], calls: asked.map((c) => ({ id: c.id, name: c.function.name, args: c.function.arguments })) };
		}
	};
}

/** The Responses interface. OpenAI is told to keep nothing, so what the model thought goes back sealed. */
function responses({ url, key, guide, tools, hear }) {
	const offered = tools.map((t) => ({ type: 'function', name: t.name, description: t.description, parameters: t.schema, strict: false }));
	return {
		said: (text) => ({ role: 'user', content: text }),
		result: (call, text) => ({ type: 'function_call_output', call_id: call.id, output: text }),
		async send({ model, items, signal }) {
			const reply = await request(`${url}/responses`, {
				method: 'POST', headers: headers(key), signal,
				body: JSON.stringify({ model, instructions: guide, input: items, tools: offered, stream: true, store: false })
			});
			const made = [];
			let whole = false;
			for await (const event of events(reply.body)) {
				const { type, item, response } = event;
				if (type === 'response.output_text.delta' || type === 'response.refusal.delta') hear.text(event.delta, event.item_id);
				if (type === 'response.output_item.added' && item.type === 'function_call') hear.step(item.call_id, item.name, 'in_progress');
				if (type === 'response.output_item.done') made.push(item);
				if (type === 'response.completed') whole = true;
				if (type === 'response.incomplete') throw Error(response.incomplete_details?.reason === 'max_output_tokens' ? CUT : STOPPED);
				if (type === 'response.failed') throw Error(response.error?.message ?? STOPPED);
				if (type === 'error') throw Error(event.message ?? STOPPED);
			}
			if (!whole) throw Error(STOPPED);
			return { made, calls: made.filter((i) => i.type === 'function_call').map((c) => ({ id: c.call_id, name: c.name, args: c.arguments })) };
		}
	};
}

export async function open({ setup, guide, tools, hear }) {
	const own = !setup.address || setup.address === HOME;
	const service = (own ? responses : chat)({ url: setup.address || HOME, key: setup.key, guide, tools: tools.list, hear });
	const items = [];
	let model = setup.model;
	let abort;

	return {
		async ask(text) {
			abort = new AbortController();
			const kept = items.length;
			items.push(service.said(text));
			try {
				for (let step = 0; step < MAX_STEPS; step++) {
					const { made, calls } = await service.send({ model, items, step, signal: abort.signal });
					items.push(...made);
					if (!calls.length) return;
					for (const call of calls) {
						let args;
						try { args = JSON.parse(call.args || '{}'); } catch {}
						const { text: said, failed } = args ? await tools.run(call.name, args) : { text: "The arguments aren't valid JSON.", failed: true };
						hear.step(call.id, undefined, failed ? 'failed' : 'completed');
						items.push(service.result(call, said));
					}
				}
				throw Error('The tutor used its tools too many times without answering.');
			} catch (error) {
				items.length = kept;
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
