<script lang="ts">
	import Header from '#lib/header/Header.svelte';
	import { activeLaws } from '#lib/stores/active-laws';
	import { house } from '#lib/stores/house';
	import { mortgage } from '#lib/stores/mortgage';
	import { user } from '#lib/stores/user';
	import { Container } from '@sveltestrap/sveltestrap';
	import { onMount } from 'svelte';
	import '../app.css';

	// Apply the values saved in a previous visit
	onMount(() => {
		[user, house, mortgage, activeLaws].forEach((store) => store.restore());
	});
</script>

<Header />

<Container fluid>
	<main class="col-md-8 offset-md-2">
		<slot />
	</main>
</Container>
