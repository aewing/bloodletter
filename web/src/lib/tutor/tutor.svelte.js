import { ask, desktop } from '../desk.js';
import { kept } from '../kept.js';
import { learner } from '../learner.svelte.js';
import { screen } from '../screen.svelte.js';
import { leaveAgent } from './agent.js';
import { describe, GUIDE } from './guide.js';
import { tools } from './tools.js';

/** What a step means to the learner. Agents put their own words around the names of our tools. */
const STEPS = {
	list_concepts: 'Looking at your progress', read_manual: 'Reading the manual', mark_explained: 'Noting what you read',
	mark_hinted: 'Noting the hint', try_code: 'Trying code with the compiler', propose_exercise: 'Writing an exercise', open_lesson: 'Opening a lesson'
};
const stepWords = (title = 'Working') => STEPS[Object.keys(STEPS).find((name) => title.includes(name))] ?? title;

/** The ways to reach an AI. Loaded when they are used. */
const WAYS = {
	acp: () => import('./acp.js'), claude: () => import('./claude-code.js'), codex: () => import('./codex.js'),
	'claude-api': () => import('./claude-api.js'), 'openai-api': () => import('./openai-api.js')
};

/** The AI programs that the desktop app can start. */
export const offers = desktop ? await ask('agents') : { kinds: [] };

/**
 * How the learner's tutor is reached: `way` is one of `WAYS`, `name` what the learner calls it. A program
 * has a `start`, a service has an `address`, a `key` and a `model`.
 */
function read() {
	try { return JSON.parse(kept.get('tutor')) || undefined; } catch { return undefined; }
}

class Tutor {
	shown = $state(kept.get('tutor.shown') === 'yes');
	setup = $state.raw(read());
	/** Whether the learner is choosing another tutor. */
	choosing = $state(false);
	/** `{ from: 'you', text }` or `{ from: 'tutor', text, steps, trouble, stopped }`, oldest first. */
	messages = $state([]);
	busy = $state(false);
	/** What the learner has to do outside the app before it goes on. */
	waiting = $state('');
	/** Something an agent wants to do and the learner must allow: `{ title, options, choose }`. */
	question = $state.raw();
	models = $state.raw([]);
	model = $state('');

	#voice;
	#described = '';
	#stopped = false;

	show(shown = true) {
		this.shown = shown;
		kept.set('tutor.shown', shown ? 'yes' : '');
	}

	/** Chooses a tutor and starts a new conversation. */
	use(setup) {
		this.fresh();
		this.setup = setup;
		this.choosing = false;
		this.models = [];
		this.model = setup?.model ?? '';
		kept.set('tutor', setup ? JSON.stringify(setup) : '');
	}

	fresh() {
		this.#voice?.close();
		this.#voice = undefined;
		// It may still be starting, or waiting for the learner to sign in.
		leaveAgent();
		this.#described = '';
		this.#answer('');
		this.messages = [];
		this.waiting = '';
		this.busy = false;
	}

	async ask(text) {
		if (this.busy || !text.trim()) return;
		this.show();
		if (!this.setup) return;
		this.messages.push({ from: 'you', text: text.trim() }, { from: 'tutor', text: '', steps: [], trouble: '', stopped: false });
		const mine = this.messages.at(-1);
		const conversation = this.messages;
		this.busy = true;
		this.#stopped = false;
		const now = describe(screen);
		const words = now && now !== this.#described ? `<screen>\n${now}\n</screen>\n\n${text.trim()}` : text.trim();
		try {
			if (!this.#voice) {
				const voice = await this.#open();
				if (conversation !== this.messages) return voice.close();
				this.#voice = voice;
			}
			if (!this.#stopped) await this.#voice.ask(words);
			this.#described = now;
		} catch (error) {
			mine.trouble = error.message;
		}
		// A new conversation may have started in the meantime.
		if (conversation !== this.messages) return;
		for (const step of mine.steps) if (step.state === 'in_progress' || step.state === 'pending') step.state = 'failed';
		mine.stopped = this.#stopped;
		if (!mine.text && !mine.trouble && !mine.stopped) mine.trouble = 'The tutor gave no answer.';
		this.#answer('');
		this.waiting = '';
		this.busy = false;
		await learner.refresh().catch(console.error);
	}

	stop() {
		this.#stopped = true;
		this.#answer('');
		this.#voice?.stop();
	}

	async choose(model) {
		this.model = model;
		await this.#voice?.choose(model);
		if (this.setup.key !== undefined) {
			this.setup = { ...this.setup, model };
			kept.set('tutor', JSON.stringify(this.setup));
		}
	}

	/** Connects without asking anything, to find out early whether it works. */
	async #open() {
		const { way, start, name } = this.setup;
		const conversation = this.messages;
		const current = () => (conversation === this.messages ? conversation.at(-1) : undefined);
		let last;
		const hear = {
			/** `part` changes when the tutor starts another paragraph, for example after using a tool. */
			text: (piece, part) => {
				const message = current();
				if (!message) return;
				if (message.text && part !== last) message.text += '\n\n';
				last = part;
				message.text += piece;
				this.waiting = '';
			},
			step: (id, title, state) => {
				const message = current();
				if (!message) return;
				const known = message.steps.find((s) => s.id === id);
				if (!known) message.steps.push({ id, title: stepWords(title), state: state ?? 'in_progress' });
				else {
					if (title) known.title = stepWords(title);
					if (state) known.state = state;
				}
			},
			allow: ({ title, options }) => new Promise((choose) => {
				if (current()) this.question = { title: stepWords(title), options, choose };
				else choose('');
			}),
			waiting: (words) => { if (current()) this.waiting = words; },
			models: (models, model) => { if (current() || !conversation.length) { this.models = models; this.model = model; } },
			ended: () => { if (conversation === this.messages) { this.#voice = undefined; this.#described = ''; } }
		};
		const { open } = await WAYS[way]();
		return open({ setup: this.setup, start, name, tools: way.endsWith('-api') ? tools : offers.tools, folder: offers.folder, guide: GUIDE, hear });
	}

	#answer(option) {
		this.question?.choose(option);
		this.question = undefined;
	}

	/** Answers what the agent asked. An empty `option` refuses. */
	allow(option) { this.#answer(option); }
}

export const tutor = new Tutor();

/** The models a service offers and the one to start with. Fails with words for the learner. */
export async function modelsOf(setup) {
	const { list } = await WAYS[setup.way]();
	return list(setup);
}
