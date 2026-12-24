<script>
	import { desktop } from '../lib/desk.js';
	import { modelsOf, offers, tutor } from '../lib/tutor/tutor.svelte.js';

	const found = offers.kinds.filter((kind) => kind.found);
	const missing = offers.kinds.filter((kind) => !kind.found).map((kind) => kind.name);

	const SERVICES = [
		{ id: 'claude', name: 'Claude', way: 'claude-api', keys: 'https://platform.claude.com/settings/keys' },
		{ id: 'openai', name: 'OpenAI', way: 'openai-api', keys: 'https://platform.openai.com/api-keys' },
		{ id: 'other', name: 'Another service' }
	];

	let service = $state();
	let way = $state('openai-api');
	let address = $state('');
	let key = $state('');
	let model = $state('');
	let command = $state('');
	let trouble = $state('');
	let busy = $state(false);
	const other = $derived(service?.id === 'other');

	async function connect(event) {
		event.preventDefault();
		trouble = '';
		const setup = { way: service.way ?? way, name: service.name, key: key.trim(), model: model.trim(), address: '' };
		if (other) {
			let url;
			try { url = new URL(address.trim()); } catch { trouble = 'The address must start with https:// or http://.'; return; }
			setup.address = url.href.replace(/\/+$/, '');
			setup.name = url.hostname;
		}
		busy = true;
		try {
			const { best } = await modelsOf(setup);
			setup.model ||= best;
			if (!setup.model) throw Error("The service doesn't say which models it has. Fill in the model's name.");
			tutor.use(setup);
		} catch (error) {
			// Some services don't list their models. Then the first question shows whether it works.
			if (error.missing && other && setup.model) tutor.use(setup);
			else trouble = error.missing && other ? "The service doesn't say which models it has. Check the address, and fill in the model's name." : error.message;
		} finally {
			busy = false;
		}
	}

	function run(event) {
		event.preventDefault();
		if (command.trim()) tutor.use({ way: 'acp', name: command.trim().split(/\s+/)[0].split('/').at(-1), start: { command: command.trim() } });
	}
</script>

<div class="connect">
	<h3>Choose your tutor</h3>
	<p>The tutor is an AI you already have. It gets the lesson you have open, your code there and your progress.</p>

	{#if desktop}
		<h4>On this computer</h4>
		{#each found as kind (kind.id)}
			<button class="choice" onclick={() => tutor.use({ way: kind.speaks, name: kind.name, start: { id: kind.id } })}><b>{kind.name}</b><span>Uses the account you're signed in with</span></button>
		{/each}
		{#if missing.length}<p class="note">{found.length ? 'Also works with' : 'Install one of these to use it here:'} {new Intl.ListFormat('en', { type: found.length ? 'conjunction' : 'disjunction' }).format(missing)}{found.length ? ' once installed' : ''}.</p>{/if}
		<details>
			<summary>Another agent</summary>
			<form onsubmit={run}>
				<label>What starts it<input bind:value={command} placeholder="my-agent --acp" spellcheck="false" autocomplete="off" /></label>
				<p class="note">Any program that speaks the Agent Client Protocol.</p>
				<button class="button" disabled={!command.trim()}>Use it</button>
			</form>
		</details>
	{:else}
		<p class="note">The desktop app can also use Claude Code, Codex and other AI programs on your computer, with no key.</p>
	{/if}

	<h4>With a key</h4>
	<div class="services" role="group" aria-label="Service">
		{#each SERVICES as s (s.id)}<button class="button" aria-pressed={service === s} onclick={() => { service = s; trouble = ''; }}>{s.name}</button>{/each}
	</div>
	{#if service}
		<form onsubmit={connect}>
			{#if other}
				<label>Address<input type="url" bind:value={address} placeholder="http://localhost:11434/v1" required spellcheck="false" /></label>
				<label>It works like
					<select bind:value={way}><option value="openai-api">OpenAI</option><option value="claude-api">Claude (Anthropic)</option></select>
				</label>
				<label>Model<input bind:value={model} placeholder="Leave empty to choose from a list" spellcheck="false" autocomplete="off" /></label>
			{/if}
			<label>{other ? 'Key, if it needs one' : 'Key'}<input type="password" bind:value={key} required={!other} autocomplete="off" spellcheck="false" /></label>
			{#if service.keys}<p class="note"><a href={service.keys} target="_blank" rel="noreferrer">Get a key from {service.name}</a></p>{/if}
			<p class="note">Your key stays {desktop ? 'on this computer' : 'in this browser'} and is sent only to that service.</p>
			{#if trouble}<p class="trouble" role="alert">{trouble}</p>{/if}
			<button class="button main" disabled={busy}>{busy ? 'Connecting…' : 'Connect'}</button>
		</form>
	{/if}

	{#if tutor.setup}
		<p class="end">
			<button class="button" onclick={() => (tutor.choosing = false)}>Keep {tutor.setup.name}</button>
			<button class="button" onclick={() => tutor.use(undefined)}>{tutor.setup.key ? 'Forget it and its key' : 'Forget it'}</button>
		</p>
	{/if}
</div>

<style>
	.connect { overflow-y: auto; padding: 20px 18px 40px; }
	h3 { font: 500 20px/1.2 var(--head); letter-spacing: 0.04em; text-transform: uppercase; margin: 0 0 8px; }
	h4 { font: 600 15px/1.3 var(--text); margin: 26px 0 10px; }
	p { margin: 0 0 12px; }
	.choice { display: block; width: 100%; padding: 11px 14px; margin-bottom: 8px; text-align: left; border: 1px solid var(--line); background: var(--panel); }
	.choice:hover { border-color: var(--soft); }
	.choice b { display: block; font-weight: 600; }
	.choice span, .note { color: var(--soft); font-size: 13.5px; }
	summary { cursor: pointer; color: var(--soft); }
	.services { display: flex; flex-wrap: wrap; gap: 8px; }
	.services [aria-pressed='true'] { border-color: var(--blood); }
	form { margin-top: 14px; }
	label { display: block; margin-bottom: 12px; font-weight: 500; }
	input, select { display: block; width: 100%; margin-top: 5px; padding: 8px 11px; font: inherit; font-weight: 400; color: inherit; background: var(--panel); border: 1px solid var(--line); }
	.trouble { color: var(--blood); }
	.end { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 30px; padding-top: 18px; border-top: 1px solid var(--line); }
</style>
