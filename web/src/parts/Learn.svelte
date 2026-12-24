<script>
	import { learner } from '../lib/learner.svelte.js';
	import { link, route } from '../lib/route.svelte.js';
	import Drop from './Drop.svelte';
	import Lesson from './Lesson.svelte';

	// Where the learner starts when the address names no lesson. It stays put when they solve something.
	const start = learner.course.next;
	const concept = $derived(learner.concept(route.id) ?? learner.concept(start) ?? learner.concepts[0]);
	const here = $derived(learner.course.subjects.find((s) => s.concepts.some((c) => c.id === concept.id)));

	const learned = (subject) => subject.concepts.filter((c) => (c.level === 'Alone' || c.level === 'Kept') && !c.left).length;
	const due = (subject) => subject.concepts.some((c) => learner.due(c.due_day) === 'Review due');

	$effect(() => {
		document.title = `${concept.name} · Bloodletter`;
	});

	/** On a narrow screen the list stays folded until asked for. */
	let listed = $state(false);
</script>

<div class="learn">
	<nav aria-label="Lessons">
		<button class="where" aria-expanded={listed} onclick={() => (listed = !listed)}>{here.name}: {concept.name}</button>
		<div class={['list', listed && 'listed']}>
			{#each learner.course.subjects as subject (subject.id)}
				<details open={subject.id === here.id}>
					<summary>{subject.name} {#if due(subject)}<em>Review</em>{/if}<span>{learned(subject)} of {subject.concepts.length}</span></summary>
					<ol>
						{#each subject.concepts as c (c.id)}
							<li>
								<a href={link('learn', c.id)} aria-current={c.id === concept.id ? 'page' : undefined} onclick={() => (listed = false)}>
									<Drop level={learner.partly(c) ? 'Partly' : c.level} />
									<span>{c.name}</span>
									{#if learner.due(c.due_day) === 'Review due'}<em>Review</em>{/if}
								</a>
							</li>
						{/each}
					</ol>
				</details>
			{/each}
		</div>
	</nav>
	{#key concept.id}<Lesson {concept} />{/key}
</div>

<style>
	.learn { display: grid; grid-template-columns: 290px minmax(0, 1fr); min-height: 0; }
	nav { overflow-y: auto; border-right: 1px solid var(--line); padding: 12px 10px 30px; }
	.where { display: none; }
	summary { display: flex; gap: 10px; align-items: baseline; padding: 8px 10px; font: 500 14px/1.3 var(--head); letter-spacing: 0.04em; text-transform: uppercase; cursor: pointer; list-style: none; }
	summary::-webkit-details-marker { display: none; }
	summary:hover { background: var(--wash); }
	summary span { margin-left: auto; font: 13px var(--text); letter-spacing: 0; text-transform: none; color: var(--soft); font-variant-numeric: tabular-nums; white-space: nowrap; }
	ol { list-style: none; margin: 2px 0 12px; padding: 0; }
	a { display: flex; align-items: center; gap: 10px; padding: 7px 10px; color: var(--soft); text-decoration: none; line-height: 1.3; }
	a:hover { color: var(--ink); }
	a[aria-current] { background: var(--wash); color: var(--ink); font-weight: 500; }
	em { font: 600 12.5px var(--text); letter-spacing: 0; text-transform: none; color: var(--blood); }
	a em { margin-left: auto; }
	@container (max-width: 1150px) {
		.learn { position: relative; grid-template: auto minmax(0, 1fr) / minmax(0, 1fr); }
		nav { overflow: visible; border-right: 0; border-bottom: 1px solid var(--line); padding: 4px 10px; }
		.where { display: flex; align-items: center; justify-content: space-between; gap: 10px; width: 100%; padding: 8px 10px; text-align: left; font-weight: 500; }
		.where::after { content: ''; flex: none; width: 7px; height: 7px; border: solid var(--soft); border-width: 0 2px 2px 0; transform: translateY(-2px) rotate(45deg); }
		.where[aria-expanded='true']::after { transform: translateY(2px) rotate(225deg); }
		.list { display: none; }
		.list.listed { display: block; position: absolute; z-index: 5; inset: 100% auto auto 0; width: min(100%, 420px); max-height: 70vh; overflow-y: auto; padding: 8px 10px 12px; background: var(--bg); border: 1px solid var(--line); border-top: 0; }
		nav { position: relative; }
	}
</style>
