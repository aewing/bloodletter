<script>
	import { learner } from '../lib/learner.svelte.js';
	import { link, route } from '../lib/route.svelte.js';
	import Drop from './Drop.svelte';
	import Lesson from './Lesson.svelte';

	// Where the learner starts when the address names no lesson. It stays put when they solve something.
	const start = learner.course.next;
	const concept = $derived(learner.concept(route.id) ?? learner.concept(start) ?? learner.concepts[0]);
</script>

<div class="learn">
	<nav aria-label="Concepts">
		{#each learner.course.subjects as subject (subject.id)}
			{const done = $derived(subject.concepts.filter((c) => c.level === 'Alone' || c.level === 'Kept').length)}
			<h2>{subject.name} <span>{done} of {subject.concepts.length}</span></h2>
			<ol>
				{#each subject.concepts as c (c.id)}
					<li>
						<a href={link('learn', c.id)} aria-current={c.id === concept.id ? 'page' : undefined}>
							<Drop level={c.level} />
							<span>{c.name}</span>
							{#if learner.due(c.due_day) === 'Review due'}<em>Review</em>{/if}
						</a>
					</li>
				{/each}
			</ol>
		{/each}
	</nav>
	{#key concept.id}<Lesson {concept} />{/key}
</div>

<style>
	.learn { display: grid; grid-template-columns: 268px minmax(0, 1fr); min-height: 0; }
	nav { overflow-y: auto; border-right: 1px solid var(--line); padding: 20px 10px 30px; }
	h2 { display: flex; justify-content: space-between; align-items: baseline; margin: 0 10px 8px; font: 600 17px/1.3 var(--read); }
	h2 span { font: 13px var(--ui); color: var(--soft); font-variant-numeric: tabular-nums; }
	ol { list-style: none; margin: 0 0 24px; padding: 0; }
	a { display: flex; align-items: center; gap: 10px; padding: 7px 10px; border-radius: 6px; color: var(--soft); text-decoration: none; line-height: 1.3; }
	a:hover { color: var(--ink); }
	a[aria-current] { background: var(--wash); color: var(--ink); font-weight: 550; }
	em { margin-left: auto; font-style: normal; font-size: 12.5px; color: var(--blood); font-weight: 600; }
	@media (max-width: 900px) {
		.learn { display: block; overflow-y: auto; }
		nav { border-right: 0; border-bottom: 1px solid var(--line); padding: 10px 6px; }
		h2 { display: none; }
		ol { display: flex; overflow-x: auto; margin: 0; }
		a { white-space: nowrap; }
	}
</style>
