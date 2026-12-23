<script>
	import { html } from '../lib/study.js';
	import { screen } from '../lib/screen.svelte.js';
	import { modelsOf, tutor } from '../lib/tutor/tutor.svelte.js';
	import Connect from './Connect.svelte';

	let text = $state('');
	let log = $state();
	const connecting = $derived(tutor.choosing || !tutor.setup);

	const ideas = $derived([
		screen.verdict && screen.verdict.state !== 'passed' && 'Help me read this error',
		screen.topic ? 'Sum up this page' : 'Explain this lesson another way',
		screen.exercise && 'Give me a small hint',
		'What should I learn next?'
	].filter(Boolean));

	// Follow the answer down, unless the learner scrolled up to read.
	let following = true;
	$effect(() => {
		const last = tutor.messages.at(-1);
		void [last?.text, last?.steps?.length, last?.trouble, tutor.question, tutor.busy];
		if (log && following) log.scrollTop = log.scrollHeight;
	});

	// A service can say which models it has. An agent says so by itself.
	$effect(() => {
		const setup = tutor.setup;
		if (setup?.way.endsWith('-api') && !tutor.models.length) {
			modelsOf(setup).then(({ models }) => { if (tutor.setup === setup) tutor.models = models; }, () => {});
		}
	});

	/** The steps of an answer, with the same one several times in a row as one. */
	function folded(steps) {
		const rows = [];
		for (const step of steps) {
			const row = rows.at(-1);
			if (row?.title === step.title) Object.assign(row, { state: step.state, times: row.times + 1 });
			else rows.push({ title: step.title, state: step.state, times: 1 });
		}
		return rows;
	}

	function send(words) {
		following = true;
		tutor.ask(words);
	}

	function submit(event) {
		event.preventDefault();
		if (tutor.busy || !text.trim()) return;
		send(text);
		text = '';
	}

	function key(event) {
		if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) submit(event);
	}
</script>

<aside aria-label="Tutor">
	<header>
		<h2>Tutor</h2>
		{#if tutor.setup && !connecting}
			<button class="who" onclick={() => (tutor.choosing = true)} title="Choose another tutor">{tutor.setup.name}</button>
			{#if tutor.models.length > 1}
				<select aria-label="Model" value={tutor.model} disabled={tutor.busy} onchange={(event) => tutor.choose(event.currentTarget.value)}>
					{#each tutor.models as m (m.id)}<option value={m.id}>{m.name}</option>{/each}
				</select>
			{/if}
		{/if}
		<span></span>
		{#if tutor.messages.length && !connecting}<button class="small" onclick={() => tutor.fresh()}>New chat</button>{/if}
		<button class="small" aria-label="Close the tutor" onclick={() => tutor.show(false)}>
			<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg>
		</button>
	</header>

	{#if connecting}
		<Connect />
	{:else}
		<div class="log" bind:this={log} onscroll={() => (following = log.scrollHeight - log.scrollTop - log.clientHeight < 60)}>
			{#if !tutor.messages.length}
				<p class="hello">Ask about the lesson you have open, or about anything in Blood. The tutor can see your code and what the compiler said.</p>
			{/if}
			{#each tutor.messages as message, i (i)}
				{#if message.from === 'you'}
					<p class="you">{message.text}</p>
				{:else}
					<div class="answer" aria-live="polite" aria-busy={tutor.busy && i === tutor.messages.length - 1}>
						{#if message.steps.length}
							<ul>
								{#each folded(message.steps) as step, n (n)}<li class={step.state}>{step.title}{#if step.times > 1}, {step.times} times{/if}</li>{/each}
							</ul>
						{/if}
						{#if message.text}<div class="prose">{@html html(message.text)}</div>{/if}
						{#if tutor.busy && i === tutor.messages.length - 1 && !message.text && !tutor.question}<p class="wait">{tutor.waiting || 'Thinking…'}</p>{/if}
						{#if message.stopped}<p class="wait">You stopped this answer.</p>{/if}
						{#if message.trouble}<p class="trouble">{message.trouble}</p>{/if}
					</div>
				{/if}
			{/each}
			{#if tutor.question}
				<div class="ask" role="group" aria-label="Permission">
					<p>{tutor.setup.name} asks to do this:</p>
					<pre>{tutor.question.title}</pre>
					<div>
						{#each tutor.question.options as option (option.id)}
							<button class="button" onclick={() => tutor.allow(option.id)}>{option.name}</button>
						{/each}
					</div>
				</div>
			{/if}
		</div>

		<form onsubmit={submit}>
			{#if !tutor.busy && !text}
				<div class="ideas">{#each ideas as idea (idea)}<button type="button" onclick={() => send(idea)}>{idea}</button>{/each}</div>
			{/if}
			<div class="field">
				<textarea rows="2" aria-label="Your question" placeholder="Ask a question" bind:value={text} onkeydown={key}></textarea>
				{#if tutor.busy}
					<button type="button" class="button" onclick={() => tutor.stop()}>Stop</button>
				{:else}
					<button class="button main" disabled={!text.trim()}>Ask</button>
				{/if}
			</div>
		</form>
	{/if}
</aside>

<style>
	aside { display: grid; grid-template: auto minmax(0, 1fr) auto / minmax(0, 1fr); min-height: 0; border-left: 1px solid var(--line); background: var(--bg); }
	header { display: flex; align-items: center; gap: 10px; padding: 0 14px 0 18px; height: 46px; border-bottom: 1px solid var(--line); }
	h2 { font: 600 18px/1 var(--read); margin: 0; }
	header span { margin-left: auto; }
	.who { overflow: hidden; text-overflow: ellipsis; color: var(--soft); white-space: nowrap; text-decoration: underline; text-decoration-color: var(--line); text-underline-offset: 3px; }
	.who:hover { color: var(--ink); }
	select { min-width: 60px; max-width: 130px; flex: 0 1 auto; font: inherit; font-size: 13px; color: var(--soft); background: var(--panel); border: 1px solid var(--line); border-radius: 5px; padding: 2px 4px; text-overflow: ellipsis; }
	.small { display: grid; flex: none; place-items: center; min-width: 28px; height: 28px; color: var(--soft); white-space: nowrap; }
	.small:hover { color: var(--ink); }
	.log { overflow-y: auto; padding: 18px 18px 8px; overflow-wrap: anywhere; }
	.hello { margin: 0; color: var(--soft); }
	.you { width: fit-content; max-width: 88%; margin: 18px 0 14px auto; padding: 8px 13px; border-radius: 10px 10px 2px 10px; background: var(--wash); white-space: pre-wrap; }
	.answer .prose { font-size: 16.5px; line-height: 1.55; }
	.answer :global(pre) { padding: 11px 12px; }
	.answer :global(pre code) { font-size: 12.5px; }
	ul { list-style: none; margin: 0 0 10px; padding: 0; color: var(--soft); font-size: 13.5px; }
	li::before { content: ''; display: inline-block; width: 7px; height: 7px; margin-right: 9px; border-radius: 50%; background: var(--good); }
	li:is(.in_progress, .pending)::before { background: var(--soft); }
	li.failed::before { background: var(--blood); }
	.wait { margin: 6px 0 0; color: var(--soft); }
	.trouble { margin: 8px 0; color: var(--blood); }
	.ask { margin: 14px 0; padding: 12px 14px; border: 1px solid var(--line); border-radius: 8px; background: var(--panel); }
	.ask p { margin: 0 0 8px; font-weight: 550; }
	.ask pre { margin: 0 0 12px; max-height: 160px; overflow: auto; font: 13px/1.5 var(--code); white-space: pre-wrap; }
	.ask div { display: flex; flex-wrap: wrap; gap: 8px; }
	.ask .button { white-space: normal; text-align: left; }
	form { padding: 10px 14px 14px; }
	.ideas { display: flex; flex-wrap: wrap; gap: 7px; margin-bottom: 10px; }
	.ideas button { padding: 4px 11px; border: 1px solid var(--line); border-radius: 20px; color: var(--soft); font-size: 13.5px; text-align: left; }
	.ideas button:hover { color: var(--ink); border-color: var(--soft); }
	.field { display: flex; align-items: end; gap: 8px; }
	textarea { flex: 1; min-width: 0; resize: none; max-height: 200px; field-sizing: content; padding: 8px 11px; font: inherit; color: inherit; background: var(--panel); border: 1px solid var(--line); border-radius: 8px; }
</style>
