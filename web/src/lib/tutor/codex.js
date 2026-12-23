// Codex, through its app server. It may read files but not change them, and never runs outside its sandbox.
import { rpcAgent } from './agent.js';

export async function open({ start, tools, folder, guide, hear }) {
	let thread;
	let turn;
	let id;
	const agent = await rpcAgent(start, {
		// It is told never to ask. Whatever it still asks is declined.
		answer: async (method) => (method === 'mcpServer/elicitation/request' ? { action: 'decline', content: null, _meta: null } : undefined),
		noted(method, params) {
			if (params?.threadId !== thread) return;
			if (method === 'item/agentMessage/delta') hear.text(params.delta, params.itemId);
			if (method === 'item/started' || method === 'item/completed') {
				const { item } = params;
				const failed = item.status === 'failed' || item.error;
				const state = method === 'item/started' ? 'in_progress' : failed ? 'failed' : 'completed';
				if (item.type === 'mcpToolCall') hear.step(item.id, item.tool, state);
				if (item.type === 'commandExecution') hear.step(item.id, 'Reading files', state);
			}
			if (method === 'turn/completed' && turn) {
				const { done, failed } = turn;
				turn = undefined;
				if (params.turn.status === 'failed') failed(Error(explain(params.turn.error)));
				else done();
			}
		},
		ended(problem) {
			turn?.failed(Error(problem));
			turn = undefined;
			hear.ended(problem);
		}
	});

	try {
		await agent.call('initialize', { clientInfo: { name: 'bloodletter', title: 'Bloodletter', version: '0.1.0' }, capabilities: null });
		await agent.tell('initialized');
		const { account, requiresOpenaiAuth } = await agent.call('account/read', { refreshToken: false });
		if (requiresOpenaiAuth && !account) throw Error("Codex isn't signed in. Open Codex and sign in, then try again.");
		const server = { command: tools.command, args: tools.args, env: Object.fromEntries(tools.env.map((e) => [e.name, e.value])), default_tools_approval_mode: 'approve' };
		const opened = await agent.call('thread/start', {
			cwd: folder, approvalPolicy: 'never', sandbox: 'read-only', ephemeral: true,
			developerInstructions: guide, config: { mcp_servers: { [tools.name]: server } }
		});
		thread = opened.thread.id;
	} catch (error) {
		agent.close();
		throw error;
	}

	return {
		ask(text) {
			return new Promise((done, failed) => {
				turn = { done, failed };
				agent.call('turn/start', { threadId: thread, input: [{ type: 'text', text, text_elements: [] }] }).then((started) => (id = started.turn.id), failed);
			});
		},
		stop: () => agent.call('turn/interrupt', { threadId: thread, turnId: id }).catch(() => {}),
		close: () => agent.close()
	};
}

const explain = (error) => (error?.codexErrorInfo === 'unauthorized' ? "Codex isn't signed in. Open Codex and sign in, then try again." : (error?.message ?? 'Codex stopped before it was done.'));
