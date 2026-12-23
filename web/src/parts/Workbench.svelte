<script>
	import { available, check } from '../lib/checker.js';
	import { learner } from '../lib/learner.svelte.js';
	import { html } from '../lib/study.js';
	import Editor from './Editor.svelte';

	let { concept, exercise } = $props();

	// The parent makes a new Workbench for each exercise, so its first values are the right ones.
	// svelte-ignore state_referenced_locally
	const key = `bloodletter.draft.${exercise.id}`;
	// svelte-ignore state_referenced_locally
	let code = $state(localStorage.getItem(key) ?? exercise.starter);
	let tab = $state('code');
	let busy = $state(false);
	let verdict = $state.raw();
	let solution = $state('');
	let asking = $state(false);

	const shown = $derived({ code, tests: exercise.tests, solution }[tab]);

	$effect(() => {
		if (code === exercise.starter) localStorage.removeItem(key);
		else localStorage.setItem(key, code);
	});

	async function submit() {
		if (busy || !available) return;
		busy = true;
		verdict = undefined;
		try {
			verdict = await check(code, exercise.tests);
			if (verdict.state === 'passed') learner.record('solved', concept.id, exercise.id);
		} catch (error) {
			verdict = { state: 'broken', errors: [], report: error.message };
		} finally {
			busy = false;
		}
	}

	function giveUp() {
		solution = learner.record('gave-up', concept.id, exercise.id);
		asking = false;
		tab = 'solution';
	}

	function startOver() {
		code = exercise.starter;
		verdict = undefined;
		tab = 'code';
	}

	const heading = { passed: 'Passed', refused: "It doesn't compile yet", failed: 'It compiles, but a test fails', broken: "The check didn't run" };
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
			<div class="verdict {verdict.state}">
				<strong>{heading[verdict.state]}</strong>
				{#if verdict.state !== 'passed'}<pre>{verdict.report}</pre>{/if}
			</div>
		{/if}
		<div class="actions">
			<button class="button main" onclick={submit} disabled={busy || !available}>{busy ? 'Checking…' : 'Check my code'}</button>
			<button class="button" onclick={startOver} disabled={code === exercise.starter}>Start over</button>
			{#if asking}
				<span>Seeing it counts as needing help.</span>
				<button class="button" onclick={giveUp}>Show it</button>
				<button class="button" onclick={() => (asking = false)}>Keep trying</button>
			{:else if !solution}
				<button class="button quiet" onclick={() => (asking = true)}>Show the solution</button>
			{/if}
		</div>
	</div>
</div>

<style>
	.bench { display: grid; grid-template: auto auto minmax(180px, 1fr) auto / minmax(0, 1fr); min-height: 0; height: 100%; }
	.task { padding: 20px 22px 6px; }
	h2 { font: 600 22px/1.25 var(--read); margin: 0 0 6px; }
	.task .prose { font-size: 17px; line-height: 1.5; }
	.files { display: flex; gap: 20px; padding: 0 22px; border-bottom: 1px solid var(--line); }
	.files button { padding: 8px 0 7px; color: var(--soft); font-weight: 550; border-bottom: 2px solid transparent; }
	.files button[aria-selected='true'] { color: var(--ink); border-bottom-color: var(--blood); }
	.code { min-height: 0; }
	.result { border-top: 1px solid var(--line); padding: 14px 22px; }
	.verdict { margin-bottom: 14px; }
	.verdict strong { color: var(--blood); font-size: 16px; }
	.verdict.passed strong { color: var(--good); }
	pre { margin: 8px 0 0; max-height: 210px; overflow: auto; font: 13px/1.55 var(--code); white-space: pre-wrap; overflow-wrap: anywhere; }
	.actions { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
	.actions span { color: var(--soft); }
	.quiet { border-color: transparent; background: none; color: var(--soft); margin-left: auto; }
</style>
