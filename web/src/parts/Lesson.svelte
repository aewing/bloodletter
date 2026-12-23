<script>
	import { untrack } from 'svelte';
	import manual from '../generated/manual.json';
	import { learner } from '../lib/learner.svelte.js';
	import { link } from '../lib/route.svelte.js';
	import { screen } from '../lib/screen.svelte.js';
	import { html } from '../lib/study.js';
	import Workbench from './Workbench.svelte';

	let { concept } = $props();

	const open = $derived(concept.exercises.filter((e) => !e.solved && !e.helped_today));
	// The parent makes a new Lesson for each concept. Solving an exercise must not switch to another.
	let chosen = $state(untrack(() => (open[0] ?? concept.exercises[0])?.id));
	const exercise = $derived(concept.exercises.find((e) => e.id === chosen));
	const another = $derived(open.find((e) => e.id !== chosen));
	const following = $derived(learner.course.next === concept.id ? undefined : learner.concept(learner.course.next));
	const needs = $derived(concept.needs.map((id) => learner.concept(id)).filter((c) => c && c.level !== 'Alone' && c.level !== 'Kept'));
	const topic = $derived(manual.topics.find((t) => t.id === concept.topic));
	const due = $derived(learner.due(concept.due_day));

	const status = $derived(
		{ Unseen: 'Not started', Read: 'Read, not solved yet', Helped: 'Solved with help', Alone: 'Solved alone', Kept: 'Remembered' }[concept.level]
	);

	$effect(() => {
		screen.concept = concept;
		return () => (screen.concept = undefined);
	});

	function explain(name) {
		const error = manual.errors[name];
		if (!error) return '';
		return `${error.when[0].toUpperCase()}${error.when.slice(1)}. To fix it, ${error.fix}.`;
	}

</script>

<article>
	<div class="page">
		<p class="status">{status}{#if due}, {due.toLowerCase()}{/if}</p>
		<h1>{concept.name}</h1>
		{#if needs.length}
			<p class="needs">Easier after {#each needs as c, i (c.id)}{i ? ' and ' : ''}<a href={link('learn', c.id)}>{c.name}</a>{/each}.</p>
		{/if}
		<div class="prose">{@html html(concept.idea)}</div>

		{#if concept.errors.length}
			<h2>What the compiler says</h2>
			<dl>
				{#each concept.errors as name (name)}
					<dt>{name}</dt>
					<dd class="prose">{@html html(explain(name))}</dd>
				{/each}
			</dl>
		{/if}
		{#if topic}<p class="more"><a href={link('manual', topic.id)}>Read about {topic.id} in the manual</a></p>{/if}
		{#if concept.level === 'Unseen'}
			<button class="button" onclick={() => learner.record('explained', concept.id)}>Mark as read</button>
		{/if}
	</div>

	{#if exercise}
		<section aria-label="Exercise">
			{#if concept.exercises.length > 1}
				<div class="pick" role="group" aria-label="Exercises">
					{#each concept.exercises as e (e.id)}
						<button aria-pressed={e.id === exercise.id} onclick={() => (chosen = e.id)}>{e.title}{#if e.solved}<span aria-label="solved"> ✓</span>{/if}</button>
					{/each}
				</div>
			{/if}
			{#key exercise.id}
				<Workbench {concept} {exercise}>
					{#snippet next()}
						{#if another}
							<button class="button main" onclick={() => (chosen = another.id)}>Next: {another.title}</button>
						{:else if following}
							<a class="button main" href={link('learn', following.id)}>Next: {following.name}</a>
						{/if}
					{/snippet}
				</Workbench>
			{/key}
		</section>
	{/if}
</article>

<style>
	article { display: grid; grid-template-columns: minmax(300px, 5fr) minmax(0, 7fr); min-height: 0; }
	.page { overflow-y: auto; padding: 34px 34px 50px; }
	.status { margin: 0 0 8px; color: var(--soft); font-size: 14px; }
	h1 { font: 600 38px/1.08 var(--read); letter-spacing: -0.022em; margin: 0 0 16px; text-wrap: balance; }
	h2 { font: 600 20px/1.3 var(--read); margin: 32px 0 10px; }
	.needs { margin: 0 0 16px; color: var(--soft); }
	dl { margin: 0; }
	dt { font: 13.5px var(--code); color: var(--blood); overflow-wrap: anywhere; }
	dd { margin: 3px 0 14px; }
	dd.prose { font-size: 16px; }
	.more { margin: 22px 0; }
	section { display: grid; grid-template: auto minmax(0, 1fr) / minmax(0, 1fr); min-width: 0; min-height: 0; border-left: 1px solid var(--line); background: var(--panel); }
	section > :global(:only-child) { grid-row: 1 / -1; }
	.pick { display: flex; gap: 18px; overflow-x: auto; padding: 0 20px; border-bottom: 1px solid var(--line); }
	.pick button { padding: 11px 0 9px; color: var(--soft); white-space: nowrap; border-bottom: 2px solid transparent; }
	.pick button[aria-pressed='true'] { color: var(--ink); border-bottom-color: var(--blood); }
	@container (max-width: 820px) {
		article { display: block; overflow-y: auto; }
		.page { overflow: visible; padding: 26px 20px; }
		section { border-left: 0; border-top: 1px solid var(--line); height: 760px; }
	}
</style>
