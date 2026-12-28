<script>
	import manual from '../generated/manual.json';
	import { desktop } from '../lib/desk.js';
	import { link } from '../lib/route.svelte.js';

	const size = import.meta.env.COMPILER_MB;

	$effect(() => {
		document.title = 'About · Bloodletter';
	});
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<main tabindex="0">
	<div class="prose">
		<h1>About Blood and this course</h1>
		<p>
			<a href="https://github.com/anomalyco/blood" target="_blank" rel="noreferrer">Blood</a> is a general-purpose programming language: programs in it compile
			to native code or WebAssembly. Like Rust, it checks at compile time who owns each value, so it needs no garbage collector. Unlike Rust, it has no
			lifetime parameters. A function also lists the services it uses, such as files or the clock, so that tests can replace them.
		</p>
		<p>
			Blood is very new. Its makers call it early pre-alpha, say that its ownership checks have known gaps, and advise against using it in production. This
			course teaches version {manual.version}, and later versions will change things.
		</p>

		<h2>How the course works</h2>
		<p>
			Each lesson explains one thing and has exercises. Blood's own compiler checks your code and runs the tests. It
			also runs every example in the lessons and checks the solution of every exercise before we publish them. Solving an exercise alone counts for more
			than solving it with help, and lessons come back for review after 1, 3, 9, 27 and 81 days.
		</p>
		<p>The course needs no account. The tutor is optional: it uses an AI service or program that you choose and connect yourself.</p>

		<h2>Writing your own programs</h2>
		<p>
			The course needs no other editor. To write programs of your own, use the editor you like. The manual lists the
			<a href={link('manual', 'editors')}>extensions for editors</a> that know Blood.
		</p>

		<h2>What happens on your device</h2>
		<p>
			{#if desktop}
				The app includes the compiler. Your code is checked on this computer, and your progress stays here.
			{:else}
				The compiler runs in your browser. It is a download of about {size} MB, which your browser keeps, so later visits work without a connection. Your code
				is checked on your device, and your progress stays in this browser. Clearing the site's data deletes it.
			{/if}
		</p>
		<p>
			There is no tracking. If you connect a tutor, that service gets your questions, the lesson, your code and your progress. Your key is stored
			{desktop ? 'on this computer' : 'in this browser'} and sent only to that service.
		</p>

		<h2>Source code</h2>
		<p>
			Bloodletter is open source under the MIT license. The <a href="https://github.com/aewing/bloodletter" target="_blank" rel="noreferrer">source code</a>
			is on GitHub, where you can also <a href="https://github.com/aewing/bloodletter/issues" target="_blank" rel="noreferrer">report a problem</a>. It isn't
			made by the makers of Blood.
			{#if !desktop}
				There is also an <a href="https://github.com/aewing/bloodletter/releases/latest" target="_blank" rel="noreferrer">app for Linux</a>. The
				<a href="./licenses.txt" target="_blank">licenses</a> of the software that this site includes are in a list of their own.
			{/if}
		</p>
		<p><a class="button main" href={link('learn')}>Go to the lessons</a></p>
	</div>
</main>

<style>
	main { overflow-y: auto; padding: 42px 20px 90px; }
	main:focus-visible { outline-offset: -2px; }
	.prose { max-width: 680px; margin: 0 auto; }
	.button { font-size: 14px; }
</style>
