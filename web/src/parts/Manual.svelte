<script>
	import manual from '../generated/manual.json';
	import { link, route } from '../lib/route.svelte.js';
	import { screen } from '../lib/screen.svelte.js';
	import { html } from '../lib/study.js';

	const topic = $derived(manual.topics.find((t) => t.id === route.id) ?? manual.topics[0]);
	let words = $state('');

	$effect(() => {
		screen.topic = topic.id;
		document.title = `Manual: ${topic.id} · Bloodletter`;
		return () => (screen.topic = '');
	});
	const found = $derived.by(() => {
		const wanted = words.trim().toLowerCase();
		if (!wanted) return manual.topics;
		return manual.topics.filter((t) => `${t.id} ${t.about} ${t.text}`.toLowerCase().includes(wanted));
	});

	/** The guide links to files in Blood's repository. */
	const page = $derived(html(topic.text).replaceAll(/href="(?:\.\.\/)+([^"]+)"/g, `href="https://github.com/anomalyco/blood/blob/v${manual.version}/$1"`));
</script>

<div class="manual">
	<nav aria-label="Manual">
		<input type="search" placeholder="Search the manual" aria-label="Search the manual" bind:value={words} />
		<ul>
			{#each found as t (t.id)}
				<li>
					<a href={link('manual', t.id)} aria-current={t.id === topic.id ? 'page' : undefined}><b>{t.id}</b><span>{t.about}</span></a>
				</li>
			{:else}
				<li class="none">Nothing in the manual mentions that.</li>
			{/each}
		</ul>
	</nav>
	{#key topic.id}<main><div class="prose">{@html page}</div></main>{/key}
</div>

<style>
	.manual { display: grid; grid-template-columns: 300px minmax(0, 1fr); min-height: 0; }
	nav { overflow-y: auto; border-right: 1px solid var(--line); padding: 14px 10px 30px; }
	input { width: 100%; padding: 8px 11px; margin-bottom: 10px; font: inherit; color: inherit; background: var(--panel); border: 1px solid var(--line); border-radius: 6px; }
	ul { list-style: none; margin: 0; padding: 0; }
	a { display: block; padding: 8px 11px; border-radius: 6px; color: var(--ink); text-decoration: none; }
	a[aria-current] { background: var(--wash); }
	b { display: block; font: 600 17px/1.3 var(--read); text-transform: capitalize; }
	span { display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; color: var(--soft); font-size: 13px; line-height: 1.4; }
	.none { padding: 10px; color: var(--soft); }
	main { overflow-y: auto; padding: 42px 40px 90px; }
	main .prose { max-width: 740px; margin: 0 auto; }
	@container (max-width: 860px) {
		.manual { display: block; overflow-y: auto; }
		nav { border-right: 0; border-bottom: 1px solid var(--line); max-height: 260px; }
		main { overflow: visible; padding: 26px 20px 60px; }
	}
</style>
