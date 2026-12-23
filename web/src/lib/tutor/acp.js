// Agents that speak the Agent Client Protocol, https://agentclientprotocol.com.
import { rpcAgent } from './agent.js';

const SIGN_IN = -32000;
/** How agents name our own tools when they ask. Those only teach, so nobody has to allow them. */
const OURS = /^(mcp__)?bloodletter_{1,2}[a-z_]+$/;

export async function open({ start, name, tools, folder, guide, hear }) {
	let first = true;
	let session;
	const agent = await rpcAgent(start, {
		async answer(method, params) {
			if (method !== 'session/request_permission') return;
			const once = OURS.test(params.toolCall?.title) && params.options.find((o) => o.kind === 'allow_once');
			const chosen = once ? once.optionId : await hear.allow({
				title: params.toolCall?.title ?? 'use a tool',
				options: params.options.map((o) => ({ id: o.optionId, name: o.name, yes: o.kind?.startsWith('allow') }))
			});
			return { outcome: chosen ? { outcome: 'selected', optionId: chosen } : { outcome: 'cancelled' } };
		},
		noted(method, params) {
			if (method !== 'session/update' || params.sessionId !== session) return;
			const update = params.update;
			if (update.sessionUpdate === 'agent_message_chunk' && update.content.type === 'text') hear.text(update.content.text, update.messageId);
			if (update.sessionUpdate === 'tool_call' || update.sessionUpdate === 'tool_call_update') hear.step(update.toolCallId, update.title, update.status);
			if (update.sessionUpdate === 'config_option_update') models(update.configOptions);
		},
		ended: hear.ended
	});

	let model;
	function models(options = []) {
		model = options.find((o) => o.category === 'model' && o.type === 'select');
		if (model) hear.models(model.options.flatMap((o) => o.options ?? o).map((o) => ({ id: o.value, name: o.name })), model.currentValue);
	}

	try {
		const { protocolVersion, authMethods = [] } = await agent.call('initialize', {
			protocolVersion: 1,
			clientCapabilities: { fs: { readTextFile: false, writeTextFile: false }, terminal: false },
			clientInfo: { name: 'bloodletter', title: 'Bloodletter', version: '0.1.0' }
		});
		if (protocolVersion !== 1) throw Error(`${name} speaks a version of the Agent Client Protocol that Bloodletter doesn't know.`);
		const begin = () => agent.call('session/new', { cwd: folder, mcpServers: [tools] });
		const opened = await begin().catch(async (error) => {
			if (error.code !== SIGN_IN) throw error;
			const method = authMethods.find((m) => (m.type ?? 'agent') === 'agent');
			if (!method) throw Error(`${name} isn't signed in. Open ${name} and sign in, then try again.`);
			hear.waiting(`Sign in to ${name} in the window it opens.`);
			await agent.call('authenticate', { methodId: method.id });
			return begin();
		});
		session = opened.sessionId;
		models(opened.configOptions);
		// Whatever the learner lets this agent do elsewhere, here it asks first.
		if (opened.modes?.availableModes.some((m) => m.id === 'default') && opened.modes.currentModeId !== 'default') {
			await agent.call('session/set_mode', { sessionId: session, modeId: 'default' });
		}
	} catch (error) {
		agent.close();
		throw error;
	}

	return {
		async ask(text) {
			const words = first ? `${guide}\n\n${text}` : text;
			first = false;
			const { stopReason } = await agent.call('session/prompt', { sessionId: session, prompt: [{ type: 'text', text: words }] });
			if (stopReason === 'refusal') throw Error(`${name} declined to answer that.`);
			if (stopReason === 'max_tokens' || stopReason === 'max_turn_requests') throw Error(`${name} stopped before it was done.`);
		},
		stop: () => agent.tell('session/cancel', { sessionId: session }),
		async choose(value) {
			const { configOptions } = await agent.call('session/set_config_option', { sessionId: session, configId: model.id, value });
			models(configOptions);
		},
		close: () => agent.close()
	};
}
