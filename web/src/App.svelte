<script>
	import manual from './generated/manual.json';
	import { learner } from './lib/learner.svelte.js';
	import { link, route } from './lib/route.svelte.js';
	import { theme } from './lib/theme.svelte.js';
	import { tutor } from './lib/tutor/tutor.svelte.js';
	import { update } from './lib/update.svelte.js';
	import About from './parts/About.svelte';
	import Learn from './parts/Learn.svelte';
	import Manual from './parts/Manual.svelte';
	import Tutor from './parts/Tutor.svelte';

	$effect(() => {
		document.documentElement.dataset.theme = theme.dark ? 'dark' : 'light';
		const colour = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
		for (const meta of document.querySelectorAll('meta[name="theme-color"]')) meta.content = colour;
	});
</script>

<header>
	<a class="mark" href={link('learn')} aria-label="Bloodletter">
		<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 1.500c4.200 6.200 7.500 9.900 7.500 14a7.500 7.500 0 0 1-15 0c0-4.100 3.300-7.800 7.500-14z" fill="currentColor" /></svg>
		<span>Bloodletter</span>
	</a>
	<nav aria-label="Main">
		<a href={link('learn')} aria-current={route.view === 'learn' ? 'page' : undefined}>Learn</a>
		<a href={link('manual')} aria-current={route.view === 'manual' ? 'page' : undefined}>Manual</a>
		<a href={link('about')} aria-current={route.view === 'about' ? 'page' : undefined}>About</a>
	</nav>
	{#if update.ready}<button class="update" onclick={() => update.take()}>Update</button>{/if}
	<button class="tutor" aria-pressed={tutor.shown} onclick={() => tutor.show(!tutor.shown)}>Tutor</button>
	<span class="version">Blood {manual.version}</span>
	<button class="theme" onclick={() => theme.toggle()} aria-label={theme.dark ? 'Use the light theme' : 'Use the dark theme'}>
		<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><circle cx="12" cy="12" r="8.500" fill="none" stroke="currentColor" stroke-width="2" /><path d="M12 3.500a8.500 8.500 0 0 1 0 17z" fill="currentColor" /></svg>
	</button>
</header>

{#if learner.course.error}
	<main class="trouble">
		<h1>Your progress can't be opened</h1>
		<p>{learner.course.error} It hasn't been changed.</p>
	</main>
{:else}
	<div class={['work', tutor.shown && 'tutoring']}>
		<div class="view">{#if route.view === 'manual'}<Manual />{:else if route.view === 'about'}<About />{:else}<Learn />{/if}</div>
		{#if tutor.shown}<Tutor />{/if}
	</div>
{/if}

<style>
	:global(#app) { display: grid; grid-template-rows: auto minmax(0, 1fr); }
	header { display: flex; align-items: center; gap: 26px; padding: 0 18px; height: 50px; border-bottom: 1px solid var(--line); }
	.mark { display: flex; align-items: center; gap: 7px; font: 600 21px/1 var(--read); letter-spacing: -0.015em; color: var(--ink); text-decoration: none; }
	.mark svg { color: var(--blood); }
	nav { display: flex; gap: 20px; margin-right: auto; height: 100%; }
	nav a { display: flex; align-items: center; color: var(--soft); text-decoration: none; font-weight: 550; border-bottom: 2px solid transparent; border-top: 2px solid transparent; }
	nav a:hover { color: var(--ink); }
	nav a[aria-current] { color: var(--ink); border-bottom-color: var(--blood); }
	.work { display: grid; grid-template-columns: minmax(0, 1fr); min-height: 0; }
	.tutoring { grid-template-columns: minmax(0, 1fr) clamp(340px, 30vw, 460px); }
	/* The parts lay themselves out by the room the tutor leaves them. */
	.view { container-type: inline-size; display: grid; grid-template: minmax(0, 1fr) / minmax(0, 1fr); min-height: 0; }
	.tutor { padding: 4px 13px; border: 1px solid var(--line); border-radius: 6px; font-weight: 550; }
	.tutor:hover { border-color: var(--soft); }
	.tutor[aria-pressed='true'] { background: var(--wash); border-color: transparent; }
	.update { padding: 4px 13px; border: 1px solid var(--blood); border-radius: 6px; font-weight: 550; }
	.version { color: var(--soft); font-size: 13px; }
	.theme { display: grid; place-items: center; width: 32px; height: 32px; color: var(--soft); }
	.theme:hover { color: var(--ink); }
	.trouble { padding: 60px 24px; max-width: 620px; margin: 0 auto; }
	@media (max-width: 860px) {
		.tutoring { grid-template-columns: minmax(0, 1fr); }
		.tutoring .view { display: none; }
	}
	@media (max-width: 520px) { header { gap: 16px; padding: 0 12px; } .version { display: none; } }
	@media (max-width: 440px) { .mark span { display: none; } }
</style>
