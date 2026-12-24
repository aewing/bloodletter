<script>
	/** A drop that fills as a concept is learned. */
	let { level } = $props();
	const fills = { Unseen: 0, Read: 0.25, Helped: 0.55, Partly: 0.75, Alone: 1, Kept: 1 };
	const words = { Unseen: 'Not started', Read: 'Read', Helped: 'Solved with help', Partly: 'Partly solved', Alone: 'Solved alone', Kept: 'Remembered' };
	const id = $props.id();
	const top = $derived(22 - 20.5 * fills[level]);
</script>

<svg viewBox="0 0 24 24" width="17" height="17" role="img" aria-label={words[level]}>
	<title>{words[level]}</title>
	<clipPath {id}><rect x="0" y={top} width="24" height="24" /></clipPath>
	<path class="fill" d="M12 1.500c4.200 6.200 7.500 9.900 7.500 14a7.500 7.500 0 0 1-15 0c0-4.100 3.300-7.800 7.500-14z" clip-path="url(#{id})" />
	<path class={['edge', level !== 'Unseen' && 'started']} d="M12 1.500c4.200 6.200 7.500 9.900 7.500 14a7.500 7.500 0 0 1-15 0c0-4.100 3.300-7.800 7.500-14z" />
	{#if level === 'Kept'}<path class="tick" d="M8.500 15.500l2.500 2.500 4.500-5" />{/if}
</svg>

<style>
	svg { flex: none; overflow: visible; }
	.fill { fill: var(--stamp); }
	.edge { fill: none; stroke: var(--soft); stroke-width: 1.6; }
	.edge.started { stroke: var(--blood); }
	.tick { fill: none; stroke: var(--on-stamp); stroke-width: 2.4; }
</style>
