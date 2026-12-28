<script lang="ts">
	import Header from '#lib/header/Header.svelte';
	import { decodeState } from '#lib/share';
	import { restoreAll } from '#lib/stores';
	import { Container } from '@sveltestrap/sveltestrap';
	import { onMount, type Snippet } from 'svelte';
	import '../app.css';

	let { children }: { children: Snippet } = $props();

	// Apply a shared link if there is one, otherwise the values saved in a previous visit
	onMount(() => {
		const shared = decodeState(location.hash);
		restoreAll(shared);
		if (shared) history.replaceState(null, '', location.pathname + location.search);
	});
</script>

<Header />

<Container fluid>
	<main class="col-md-8 offset-md-2">
		{@render children()}
	</main>
</Container>
