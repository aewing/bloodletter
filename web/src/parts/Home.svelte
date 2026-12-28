<script>
	import { desktop } from '../lib/desk.js';
	import { learner } from '../lib/learner.svelte.js';
	import { link } from '../lib/route.svelte.js';
	import Example from './Example.svelte';

	const first = $derived(learner.concepts[0]);
	/** Nothing when all is learned and no review is due. */
	const next = $derived(learner.concept(learner.course.next));
	const exercises = $derived(learner.concepts.reduce((sum, concept) => sum + concept.exercises.length, 0));

	$effect(() => {
		document.title = 'Bloodletter: learn the Blood programming language';
	});
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<main tabindex="0">
	<div class="page">
		<div class="top">
			<div>
				<h1>Learn the Blood programming language</h1>
				<div class="prose">
					<p>Blood is a new general-purpose programming language. Its programs compile to native code or WebAssembly.</p>
					<p>
						Bloodletter is a free course with short lessons and exercises. Blood's own compiler checks your code
						{desktop ? 'on this computer. You need no account.' : 'in this page, so there is nothing to install. You need no account.'}
					</p>
				</div>
				<p class="go">
					<a class="button main" href={link('learn', next?.id)}>{learner.fresh ? 'Start the first lesson' : next ? `Continue: ${next.name}` : 'Go to the lessons'}</a>
					<a class="button" href={link('about')}>About Blood</a>
				</p>
			</div>
			<figure>
				<Example code={first.example} />
				<figcaption>A function in Blood, with a test for it</figcaption>
			</figure>
		</div>

		<h2>How the course works</h2>
		<dl class="how">
			<div><dt>Read</dt><dd>There are {learner.concepts.length} short lessons. Each explains one thing and has an example.</dd></div>
			<div><dt>Solve</dt><dd>There are {exercises} exercises. The compiler checks your code and runs tests on it.</dd></div>
			<div><dt>Review</dt><dd>A lesson you have solved comes back the next day, and then after longer and longer breaks.</dd></div>
			<div><dt>Ask</dt><dd>An AI tutor can help, if you connect one that you already use. The course works without it.</dd></div>
		</dl>

		<h2>What you learn</h2>
		<ul>
			{#each learner.course.subjects as subject (subject.id)}
				<li><a href={link('learn', subject.concepts[0].id)}>{subject.name}</a><span>{subject.about}</span></li>
			{/each}
		</ul>

		<p class="early">Blood is at an early stage. Its makers advise against using it in production, and later versions will change things.</p>
	</div>
</main>

<style>
	main { overflow-y: auto; padding: 56px 28px 80px; }
	main:focus-visible { outline-offset: -2px; }
	.page { max-width: 1040px; margin: 0 auto; }
	.top { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 420px); gap: 48px; align-items: center; }
	h1 { font: 500 42px/1.15 var(--head); letter-spacing: 0.04em; text-transform: uppercase; margin: 0 0 20px; text-wrap: balance; }
	h2 { font: 500 21px/1.3 var(--head); letter-spacing: 0.04em; text-transform: uppercase; margin: 56px 0 14px; }
	.go { display: flex; flex-wrap: wrap; gap: 12px; margin: 26px 0 0; }
	.go .button { padding: 10px 18px; }
	.go .button:not(.main) { color: var(--ink); }
	figure { margin: 0; min-width: 0; }
	figure :global(pre) { margin: 0; padding: 20px 22px; font-size: 14px; }
	figcaption { margin-top: 8px; color: var(--soft); font-size: 13px; }
	.how { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 24px; margin: 0; }
	.how div { padding-top: 12px; border-top: 3px solid var(--stamp); }
	dt { font: 500 17px/1.3 var(--head); letter-spacing: 0.04em; text-transform: uppercase; }
	dd { margin: 6px 0 0; color: var(--soft); }
	ul { list-style: none; margin: 0; padding: 0; border-top: 1px solid var(--line); }
	li { display: grid; grid-template-columns: 230px minmax(0, 1fr); gap: 2px 20px; padding: 9px 0; border-bottom: 1px solid var(--line); }
	li span { color: var(--soft); }
	@media (pointer: coarse) { li a { display: block; margin: -9px 0; padding: 9px 0; } }
	.early { margin: 32px 0 0; color: var(--soft); }
	@container (max-width: 860px) {
		main { padding: 32px 20px 60px; }
		.top { grid-template-columns: minmax(0, 1fr); gap: 32px; }
		h1 { font-size: 34px; }
		h2 { margin-top: 44px; }
		.how { grid-template-columns: repeat(2, minmax(0, 1fr)); }
	}
	@container (max-width: 520px) {
		h1 { font-size: 29px; }
		.how, li { grid-template-columns: minmax(0, 1fr); }
		.how { gap: 18px; }
		figure :global(pre) { padding: 14px 16px; font-size: 12.5px; }
	}
</style>
