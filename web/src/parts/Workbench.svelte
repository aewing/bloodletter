<script>
	import { kept } from '../lib/kept.js';
	import { learner } from '../lib/learner.svelte.js';
	import { screen } from '../lib/screen.svelte.js';
	import { html } from '../lib/study.js';
	import { tutor } from '../lib/tutor/tutor.svelte.js';
	import Editor from './Editor.svelte';

	let { concept, exercise, next } = $props();

	// The parent makes a new Workbench for each exercise, so its first values are the right ones.
	// svelte-ignore state_referenced_locally
	const key = `draft.${exercise.id}`;
	// svelte-ignore state_referenced_locally
	let code = $state(kept.get(key) || exercise.starter);
	let tab = $state('code');
	let busy = $state(false);
	let verdict = $state.raw();
	/** The code that `verdict` is about. */
	let checked = $state.raw('');
	let solution = $state('');
	let asking = $state(false);

	const old = $derived(!!verdict && code !== checked);
	const shown = $derived({ code, tests: exercise.tests, solution }[tab]);

	$effect(() => {
		kept.set(key, code === exercise.starter ? '' : code);
	});

	$effect(() => {
		Object.assign(screen, { exercise, code, verdict, old });
		return () => Object.assign(screen, { exercise: undefined, code: '', verdict: undefined, old: false });
	});

	$effect(() => learner.prepare());

	async function submit() {
		if (busy) return;
		busy = true;
		verdict = undefined;
		checked = code;
		try {
			verdict = await learner.submit(concept.id, exercise, code);
		} catch (error) {
			verdict = { state: 'broken', errors: [], report: error.message };
		} finally {
			busy = false;
		}
	}

	async function giveUp() {
		asking = false;
		solution = await learner.record('gave-up', concept.id, exercise.id);
		tab = 'solution';
	}

	function startOver() {
		code = exercise.starter;
		verdict = undefined;
		tab = 'code';
	}

	const heading = { passed: 'Passed', refused: "It doesn't compile yet", failed: 'It compiles, but a test fails', sidestepped: "It works, but doesn't use this lesson's topic yet", broken: "The check didn't run" };
</script>

<div class="bench">
	<div class="task">
		<h2>{exercise.title}</h2>
		<div class="prose">{@html html(exercise.prompt)}</div>
	</div>

	<div class="files" role="tablist">
		<button role="tab" aria-selected={tab === 'code'} onclick={() => (tab = 'code')}>Your code</button>
		<button role="tab" aria-selected={tab === 'tests'} onclick={() => (tab = 'tests')}>Tests</button>
		{#if solution}<button role="tab" aria-selected={tab === 'solution'} onclick={() => (tab = 'solution')}>Solution</button>{/if}
	</div>

	<div class="code">
		{#if tab === 'code'}
			<Editor bind:value={code} label="Your code" onsubmit={submit} />
		{:else}
			{#key tab}<Editor value={shown} readonly label={tab === 'tests' ? 'Tests, read only' : 'Solution, read only'} />{/key}
		{/if}
	</div>

	<div class="result" aria-live="polite">
		{#if verdict}
			<div class={['verdict', verdict.state, old && 'old']}>
				<strong>{heading[verdict.state]}</strong>
				{#if old}<span>You have changed the code since this check.</span>{/if}
				{#if verdict.state !== 'passed'}<pre>{verdict.report}</pre>{/if}
			</div>
		{/if}
		{#if learner.waiting && !busy && !verdict}<p class="loading">{learner.waiting}. It runs on your device, so it only loads once.</p>{/if}
		<div class="actions">
			{#if verdict?.state === 'passed'}{@render next()}{/if}
			<button class={['button', verdict?.state !== 'passed' && 'main']} onclick={submit} disabled={busy}>{busy ? learner.waiting || 'Checking…' : 'Check my code'}</button>
			{#if verdict && verdict.state !== 'passed'}<button class="button" onclick={() => tutor.ask('Help me read this error')}>Ask the tutor</button>{/if}
			<button class="button" onclick={startOver} disabled={code === exercise.starter}>Start over</button>
			{#if asking}
				<div class="asking">
					<span>If you look, this exercise counts as solved with help.</span>
					<button class="button" onclick={giveUp}>Show it</button>
					<button class="button" onclick={() => (asking = false)}>Keep trying</button>
				</div>
			{:else if !solution}
				<button class="button quiet" onclick={() => (asking = true)}>Show the solution</button>
			{/if}
		</div>
	</div>
</div>

<style>
	.bench { display: grid; grid-template: auto auto minmax(180px, 1fr) auto / minmax(0, 1fr); min-height: 0; height: 100%; }
	/* The keyboard button and a finger need room beside the code. */
	@media (pointer: coarse) { .bench { grid-template-rows: auto auto minmax(260px, 1fr) auto; } }
	.task { padding: 20px 22px 6px; }
	h2 { font: 500 18px/1.25 var(--head); letter-spacing: 0.04em; text-transform: uppercase; margin: 0 0 6px; }
	.task .prose { font-size: 15px; line-height: 1.5; }
	.files { display: flex; gap: 20px; padding: 0 22px; border-bottom: 1px solid var(--line); }
	.files button { padding: 8px 0 7px; color: var(--soft); text-transform: uppercase; border-bottom: 3px solid transparent; }
	.files button[aria-selected='true'] { color: var(--ink); border-bottom-color: var(--stamp); }
	.code { min-height: 0; }
	.result { border-top: 1px solid var(--line); padding: 14px 22px; }
	.verdict { margin-bottom: 14px; }
	.verdict strong { color: var(--blood); font-size: 14.5px; }
	.verdict.passed strong { color: var(--good); }
	.verdict span { margin-left: 1ch; color: var(--soft); }
	.old pre { color: var(--soft); }
	pre { margin: 8px 0 0; max-height: 210px; overflow: auto; font: 13px/1.55 var(--text); font-variant-ligatures: none; white-space: pre-wrap; overflow-wrap: anywhere; }
	.loading { margin: 0 0 10px; color: var(--soft); font-size: 14px; }
	/* Buttons that don't fit go above the others, so that the first one stays in its place. */
	.actions { display: flex; flex-wrap: wrap-reverse; gap: 10px; align-items: center; }
	.asking { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
	.asking span { color: var(--soft); }
	.quiet { border-color: transparent; background: none; color: var(--soft); margin-left: auto; }
</style>
