<script lang="ts">
	import { planToCsv } from '#lib/csv';
	import { calculateMortgagePlan } from '#lib/finance';
	import { encodeState } from '#lib/share';
	import { snapshot } from '#lib/stores';
	import { mortgage } from '#lib/stores/mortgage';
	import { Button } from '@sveltestrap/sveltestrap';

	let { kind }: { kind: 'share' | 'csv' } = $props();

	let message = $state('');
	let timer: ReturnType<typeof setTimeout>;

	const notify = (text: string) => {
		message = text;
		clearTimeout(timer);
		timer = setTimeout(() => (message = ''), 3000);
	};

	async function copyLink() {
		const url = location.origin + location.pathname + encodeState(snapshot());
		try {
			await navigator.clipboard.writeText(url);
			notify('Link copiato negli appunti');
		} catch {
			// clipboard not available (e.g. insecure context): let the user copy it by hand
			prompt('Copia questo link:', url);
		}
	}

	function downloadCsv() {
		const csv = planToCsv(calculateMortgagePlan($mortgage));
		const url = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }));
		const link = document.createElement('a');
		link.href = url;
		link.download = 'piano-ammortamento.csv';
		link.click();
		URL.revokeObjectURL(url);
	}
</script>

<div class="d-flex align-items-center gap-2 mb-2">
	{#if kind === 'share'}
		<Button color="secondary" outline size="sm" onclick={copyLink}>
			Copia link con i miei dati
		</Button>
	{:else}
		<Button color="secondary" outline size="sm" onclick={downloadCsv}>
			Scarica il piano (CSV)
		</Button>
	{/if}
	<span class="text-muted small" role="status" aria-live="polite">{message}</span>
</div>
