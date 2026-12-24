<script>
	import manual from './generated/manual.json';
	import { learner } from './lib/learner.svelte.js';
	import { link, route } from './lib/route.svelte.js';
	import { theme } from './lib/theme.svelte.js';
	import { tutor } from './lib/tutor/tutor.svelte.js';
	import { update } from './lib/update.svelte.js';
	import About from './parts/About.svelte';
	import Home from './parts/Home.svelte';
	import Learn from './parts/Learn.svelte';
	import Manual from './parts/Manual.svelte';
	import Tutor from './parts/Tutor.svelte';

	/** The bare address explains the course to someone new, and takes a learner back to their lesson. Decided once, so that the page doesn't change while someone reads it. */
	const start = learner.fresh ? 'home' : 'learn';
	const view = $derived(route.view || start);

	$effect(() => {
		document.documentElement.dataset.theme = theme.dark ? 'dark' : 'light';
		const colour = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
		for (const meta of document.querySelectorAll('meta[name="theme-color"]')) meta.content = colour;
	});
</script>

<!-- Gives the red stamps the rough edges of blood-lang.org. -->
<svg class="ink" width="0" height="0" aria-hidden="true">
	<filter id="rough" x="-5%" y="-20%" width="110%" height="140%">
		<feTurbulence type="fractalNoise" baseFrequency="0.06 0.09" numOctaves="2" seed="19" />
		<feDisplacementMap in="SourceGraphic" scale="3" xChannelSelector="R" yChannelSelector="G" />
	</filter>
</svg>

<header>
	<a class="mark" href={link('home')} aria-label="Bloodletter" aria-current={view === 'home' ? 'page' : undefined}>
		<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 1.500c4.200 6.200 7.500 9.900 7.500 14a7.500 7.500 0 0 1-15 0c0-4.100 3.300-7.800 7.500-14z" fill="currentColor" /></svg>
		<span>Bloodletter</span>
	</a>
	<nav aria-label="Main">
		<a href={link('learn')} aria-current={view === 'learn' ? 'page' : undefined}>Learn</a>
		<a href={link('manual')} aria-current={view === 'manual' ? 'page' : undefined}>Manual</a>
		<a href={link('about')} aria-current={view === 'about' ? 'page' : undefined}>About</a>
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
		<div class="view">{#if view === 'home'}<Home />{:else if view === 'manual'}<Manual />{:else if view === 'about'}<About />{:else}<Learn />{/if}</div>
		{#if tutor.shown}<Tutor />{/if}
	</div>
{/if}

<style>
	:global(#app) { display: grid; grid-template-rows: auto minmax(0, 1fr); }
	.ink { position: absolute; }
	header { display: flex; align-items: center; gap: 26px; padding: 0 18px; height: 50px; border-bottom: 1px solid var(--line); }
	.mark { display: flex; align-items: center; gap: 7px; min-height: 44px; padding: 0 4px; margin: 0 -4px; font: 400 23px/1 Anton, var(--head); text-transform: uppercase; color: var(--stamp); text-decoration: none; }
	nav { display: flex; gap: 20px; margin-right: auto; height: 100%; }
	nav a { display: flex; align-items: center; color: var(--soft); text-decoration: none; text-transform: uppercase; border-bottom: 3px solid transparent; border-top: 3px solid transparent; }
	nav a:hover { color: var(--ink); }
	nav a[aria-current] { color: var(--ink); border-bottom-color: var(--stamp); }
	.work { display: grid; grid-template-columns: minmax(0, 1fr); min-height: 0; }
	.tutoring { grid-template-columns: minmax(0, 1fr) clamp(340px, 30vw, 460px); }
	/* The parts lay themselves out by the room the tutor leaves them. */
	.view { container-type: inline-size; display: grid; grid-template: minmax(0, 1fr) / minmax(0, 1fr); min-height: 0; }
	.tutor { padding: 4px 13px; border: 1px solid var(--line); font-weight: 500; }
	.tutor:hover { border-color: var(--soft); }
	.tutor[aria-pressed='true'] { background: var(--wash); border-color: transparent; }
	.update { padding: 4px 13px; border: 1px solid var(--blood); font-weight: 500; }
	.version { color: var(--soft); font-size: 13px; }
	.theme { display: grid; place-items: center; width: 32px; height: 32px; color: var(--soft); }
	.theme:hover { color: var(--ink); }
	.trouble { padding: 60px 24px; max-width: 620px; margin: 0 auto; }
	@media (max-width: 860px) {
		.tutoring { grid-template-columns: minmax(0, 1fr); }
		.tutoring .view { display: none; }
	}
	@media (max-width: 520px) {
		header { flex-wrap: wrap; gap: 0 16px; padding: 0 12px; height: auto; }
		nav { height: 49px; }
		.version { display: none; }
		/* There is no room for it beside the others. */
		.update { order: 1; width: 100%; margin-bottom: 8px; }
	}
	@media (max-width: 440px) { .mark span { display: none; } }
	@media (max-width: 380px) { header { gap: 0 9px; padding: 0 8px; } nav { gap: 12px; } .tutor { padding: 4px 9px; } }
</style>
