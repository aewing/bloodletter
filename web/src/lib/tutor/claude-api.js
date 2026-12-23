// Claude with the learner's own key, or another service that offers the same interface.
import Anthropic from '@anthropic-ai/sdk';

export const HOME = 'https://api.anthropic.com';
const DEFAULT = 'claude-opus-5-6';
/** The most times the tutor may use its tools for one answer. */
const MAX_STEPS = 24;

/** Where a declined request may be answered by another Claude model instead. */
const FALLS_BACK = /^claude-(fable-5-[12]|opus-5(-[56])?|sonnet-5-[56])$/;

function connect({ address, key }) {
	const home = !address || address === HOME;
	// Other services look for the key in one header or the other, and some need none.
	const defaultHeaders = home ? {} : { Authorization: key ? `Bearer ${key}` : null };
	return { home, client: new Anthropic({ apiKey: key || 'none', authToken: null, baseURL: address || HOME, defaultHeaders, dangerouslyAllowBrowser: true }) };
}

export async function list(setup) {
	const { client } = connect(setup);
	const models = [];
	try {
		for await (const m of client.models.list({ limit: 100 })) models.push({ id: m.id, name: m.display_name ?? m.id });
	} catch (error) {
		throw explain(error);
	}
	return { models, best: models.some((m) => m.id === DEFAULT) ? DEFAULT : models[0]?.id };
}

export async function open({ setup, guide, tools, hear }) {
	const { home, client } = connect(setup);
	const messages = [];
	let model = setup.model;
	let abort;
	const offered = tools.list.map((t) => ({ name: t.name, description: t.description, input_schema: t.schema }));

	function send() {
		const request = { model, max_tokens: home ? 64_000 : 8_192, system: guide, tools: offered, messages };
		if (!home) return client.messages.stream(request, { signal: abort.signal });
		const cached = { ...request, cache_control: { type: 'ephemeral' } };
		if (!FALLS_BACK.test(model)) return client.messages.stream(cached, { signal: abort.signal });
		return client.beta.messages.stream({ ...cached, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' }, { signal: abort.signal });
	}

	return {
		async ask(text) {
			abort = new AbortController();
			const kept = messages.length;
			messages.push({ role: 'user', content: text });
			try {
				for (let step = 0; step < MAX_STEPS; step++) {
					const stream = send();
					stream.on('streamEvent', (event) => {
						if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') hear.text(event.delta.text, `${step}.${event.index}`);
						if (event.type === 'content_block_start' && event.content_block.type === 'tool_use') hear.step(event.content_block.id, event.content_block.name, 'in_progress');
					});
					const message = await stream.finalMessage();
					if (message.stop_reason === 'refusal') throw Error('Claude declined to answer that.');
					messages.push({ role: 'assistant', content: message.content });
					if (message.stop_reason === 'pause_turn') continue;
					if (message.stop_reason !== 'tool_use') {
						if (message.stop_reason === 'max_tokens') throw Error('The answer was too long and was cut off.');
						return;
					}
					const calls = message.content.filter((block) => block.type === 'tool_use');
					messages.push({
						role: 'user',
						content: await Promise.all(calls.map(async (call) => {
							const { text: answer, failed } = await tools.run(call.name, call.input);
							hear.step(call.id, undefined, failed ? 'failed' : 'completed');
							return { type: 'tool_result', tool_use_id: call.id, content: answer, is_error: failed };
						}))
					});
				}
				throw Error('The tutor used its tools too many times without answering.');
			} catch (error) {
				// An unanswered question or an unfinished tool call can't stay in the conversation.
				messages.length = kept;
				if (abort.signal.aborted) return;
				throw explain(error);
			}
		},
		stop: () => abort?.abort(),
		choose: async (value) => { model = value; },
		close: () => abort?.abort()
	};
}

function explain(error) {
	if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) return Error("The service didn't accept the key.");
	if (error instanceof Anthropic.RateLimitError) return Error('The service says it is too many requests for now. Try again in a minute.');
	if (error instanceof Anthropic.NotFoundError) return Object.assign(Error("The service doesn't know that model, or the address is wrong."), { missing: true });
	if (error instanceof Anthropic.APIConnectionError) return Error("The service can't be reached. Check the address and your connection. A program on your own computer may also have to allow this page to use it.");
	if (error instanceof Anthropic.APIError) return Error(error.error?.error?.message ?? error.message);
	return error;
}
