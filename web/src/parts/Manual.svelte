<script>
	import manual from '../generated/manual.json';
	import { colour } from '../lib/colour.js';
	import { learner } from '../lib/learner.svelte.js';
	import { groupsOf, search } from '../lib/pages.js';
	import { link, route } from '../lib/route.svelte.js';
	import { screen } from '../lib/screen.svelte.js';
	import { html } from '../lib/study.js';
	import Example from './Example.svelte';

	const groups = $derived(groupsOf(learner.course.subjects));
	const page = $derived(groups.flatMap((group) => group.pages).find((p) => p.id === route.id));
	let words = $state('');
	const found = $derived(search(groups, words));

	$effect(() => {
		screen.page = page;
		document.title = `${page ? `${page.name} · ` : ''}Manual · Bloodletter`;
		return () => (screen.page = undefined);
	});

	/** The guides link to files in Blood's repository. */
	const text = (markdown) => html(markdown).replaceAll(/href="(?:\.\.\/)+([^"]+)"/g, `href="https://github.com/anomalyco/blood/blob/v${manual.version}/$1"`);

	/** Colours the Blood code in a page made from Markdown. */
	function colourAll(node) {
		for (const code of node.querySelectorAll('code.language-blood')) void colour(code);
		// The arrow keys can then scroll code that is wider than the page.
		for (const pre of node.querySelectorAll('pre')) if (pre.scrollWidth > pre.clientWidth) pre.tabIndex = 0;
	}
	const show = (part) => (node) => {
		if (part === route.part) node.scrollIntoView();
	};
</script>

{#snippet lessons(ids)}
	<p class="also">
		{ids.length > 1 ? 'Lessons' : 'Lesson'}:
		{#each ids.map((id) => learner.concept(id)).filter(Boolean) as c, i (c.id)}{i ? ', ' : ''}<a href={link('learn', c.id)}>{c.name}</a>{/each}
	</p>
{/snippet}

<div class="manual">
	<nav aria-label="Manual" class:idle={!words.trim()}>
		<input type="search" placeholder="Search the manual" aria-label="Search the manual" bind:value={words} />
		{#if page}<a class="all" href={link('manual')}>All pages</a>{/if}
		{#each found as group (group.name)}
			<h2>{group.name}</h2>
			<ul>
				{#each group.pages as p (p.id)}
					<li>
						<a href={link('manual', p.id)} aria-current={p.id === page?.id && !route.part ? 'page' : undefined}>{p.name}</a>
						{#if p.parts.length}
							<ul>
								{#each p.parts as part (part.id)}
									<li><a class:code={p.kind === 'library'} href={link('manual', p.id, part.id)} aria-current={part.id === route.part ? 'page' : undefined}>{part.name}</a></li>
								{/each}
							</ul>
						{/if}
					</li>
				{/each}
			</ul>
		{:else}
			<p class="none">Nothing in the manual mentions that.</p>
		{/each}
	</nav>
	{#key `${page?.id}/${route.part}`}
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<main tabindex="0">
			<div class="page">
				{#if !page}
					<h1>Manual</h1>
					{#each groups as group (group.name)}
						<h2>{group.name}</h2>
						<p class="also">{group.about}</p>
						<dl class="index">
							{#each group.pages as p (p.id)}
								<dt><a href={link('manual', p.id)}>{p.name}</a></dt>
								<dd class:code={p.kind === 'library'}>
									{#each p.parts as part, i (part.id)}{i ? ', ' : ''}<a href={link('manual', p.id, part.id)}>{p.kind === 'library' ? part.name.split('.').at(-1) : part.name}</a>{:else}{p.about}{/each}
								</dd>
							{/each}
						</dl>
					{/each}
				{:else if page.kind === 'library'}
					<h1>{page.name}</h1>
					<div class="prose">{@html html(page.about)}</div>
					{@render lessons(page.lessons)}
					{#if page.given}
						<p class="start">The examples on this page start with:</p>
						<Example code={page.given} />
					{/if}
					{#each page.entries as entry (entry.symbol)}
						<section {@attach show(entry.symbol)}>
							<h2 class="call"><code {@attach (node) => void colour(node)}>{entry.usage}</code></h2>
							<div class="prose">{@html html(entry.about)}</div>
							{#if entry.fails.length || entry.needs.length}
								<p class="also">
									{#if entry.fails.length}Fails with {#each entry.fails as name, i (name)}{i ? ' or ' : ''}<code>{name}</code>{/each}.{/if}
									{#if entry.needs.length}Needs <code>{entry.needs.join(', ')}</code>.{/if}
								</p>
							{/if}
							{#if entry.example}<Example code={entry.example} />{/if}
						</section>
					{/each}
				{:else if page.kind === 'language'}
					<h1>{page.name}</h1>
					<div class="prose"><p>{page.about}</p></div>
					{#each page.concepts as c (c.id)}
						<section {@attach show(c.id)}>
							<h2>{c.name}</h2>
							<div class="prose">{@html html(c.idea)}</div>
							<Example code={c.example} />
							<p class="also"><a href={link('learn', c.id)}>Open the lesson</a></p>
						</section>
					{/each}
				{:else if page.kind === 'own'}
					<h1>{page.name}</h1>
					<div class="prose">{@html html(page.intro)}</div>
					{#if page.lessons.length}{@render lessons(page.lessons)}{/if}
					{#each page.parts as part (part.id)}
						<section {@attach show(part.id)}>
							<h2>{part.name}</h2>
							<div class="prose">{@html html(part.words)}</div>
						</section>
					{/each}
				{:else}
					<p class="note">This is Blood's own guide, unchanged. It is written for experienced developers and AI agents.</p>
					<div class="prose" {@attach colourAll}>{@html text(page.text)}</div>
				{/if}
			</div>
		</main>
	{/key}
</div>

<style>
	.manual { display: grid; grid-template-columns: 290px minmax(0, 1fr); min-height: 0; }
	nav { overflow-y: auto; border-right: 1px solid var(--line); padding: 14px 10px 30px; }
	input { width: 100%; padding: 8px 11px; font: inherit; color: inherit; background: var(--panel); border: 1px solid var(--line); }
	nav h2 { margin: 20px 11px 5px; font: 600 13px/1.4 var(--text); color: var(--soft); }
	ul { list-style: none; margin: 0; padding: 0; }
	ul ul { margin: 0 0 6px 11px; border-left: 1px solid var(--line); }
	nav a { display: block; padding: 4px 11px; color: var(--ink); text-decoration: none; overflow-wrap: anywhere; }
	nav a:hover { background: var(--sunk); }
	nav a[aria-current] { background: var(--wash); }
	nav a.code { font: 12.5px/1.6 var(--text); }
	nav .all { display: none; }
	.none { padding: 10px; color: var(--soft); }
	main:focus-visible { outline-offset: -2px; }
	main { overflow-y: auto; padding: 42px 40px 90px; }
	.page { max-width: 740px; margin: 0 auto; }
	h1 { font: 500 31px/1.2 var(--head); letter-spacing: 0.04em; text-transform: uppercase; margin: 0 0 16px; }
	main h2 { font: 500 20px/1.2 var(--head); letter-spacing: 0.04em; text-transform: uppercase; margin: 40px 0 8px; }
	section { padding-top: 26px; margin-top: 26px; border-top: 1px solid var(--line); }
	section h2 { margin-top: 0; }
	/* Blood tells capitals and small letters apart. */
	section .call { margin: 0 0 8px; letter-spacing: 0; text-transform: none; }
	.call code { font: 600 14.5px/1.5 var(--text); font-variant-ligatures: none; white-space: pre-wrap; overflow-wrap: anywhere; }
	section .prose { font-size: 15px; }
	.also { color: var(--soft); margin: 0 0 14px; }
	.also code { font: 12.5px var(--text); }
	.start { margin: 26px 0 8px; }
	.note { margin: 0 0 28px; padding: 11px 15px; border: 1px solid var(--line); background: var(--panel); color: var(--soft); }
	.index { display: grid; grid-template-columns: 190px minmax(0, 1fr); gap: 9px 20px; margin: 0; }
	.index dt { font-weight: 600; }
	.index dd { margin: 0; color: var(--soft); }
	.index dd a { color: var(--ink); text-decoration: none; }
	.index dd a:hover { color: var(--blood); text-decoration: underline; }
	.index dd.code { font: 12.5px/1.75 var(--text); }
	@container (max-width: 860px) {
		.manual { display: block; overflow-y: auto; }
		nav { border-right: 0; border-bottom: 1px solid var(--line); max-height: 260px; padding-bottom: 14px; }
		/* The first page lists everything, so a small window needs the list only for a search. */
		nav.idle :is(h2, ul) { display: none; }
		nav.idle .all { display: block; margin-top: 6px; color: var(--blood); }
		main { overflow: visible; padding: 26px 20px 60px; }
		.index { display: block; }
		.index dt { margin-top: 12px; }
	}
	/* Room for a finger between the rows of links. */
	@media (pointer: coarse) { dd { line-height: 2.2; } }
</style>
