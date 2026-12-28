<script lang="ts">
	import { calculateMortgagePlan, groupMortgagePlanByYear } from '#lib/finance';
	import { toPrettyEuro } from '#lib/helpers';
	import { mortgage } from '#lib/stores/mortgage';
	import { Table } from '@sveltestrap/sveltestrap';

	const years = $derived(groupMortgagePlanByYear(calculateMortgagePlan($mortgage)));

	// Years whose monthly installments are shown. Collapsed by default: a 30-year plan
	// has 360 rows, and rendering them all on every keystroke makes typing sluggish.
	let expanded = $state<number[]>([]);

	const toggle = (year: number) => {
		expanded = expanded.includes(year) ? expanded.filter((y) => y !== year) : [...expanded, year];
	};
</script>

<div>
	<Table hover class="mortgage-table">
		<thead class="position-sticky bg-light">
			<tr>
				<th style="width: 10%">Anno / rata</th>
				<th>Mutuo pagato</th>
				<th>Interesse pagato</th>
				<th>Totale pagato</th>
				<th>Mutuo restante</th>
			</tr>
		</thead>
		<tbody>
			{#each years as year (year.year)}
				<tr class="fw-bold">
					<td>
						<button
							type="button"
							class="btn btn-link btn-sm p-0 text-decoration-none"
							aria-expanded={expanded.includes(year.year)}
							aria-label={`${expanded.includes(year.year) ? 'Nascondi' : 'Mostra'} le rate dell'anno ${year.year}`}
							onclick={() => toggle(year.year)}>
							{expanded.includes(year.year) ? '▾' : '▸'} Anno {year.year}
						</button>
					</td>
					<td>{toPrettyEuro(year.principalPaid)}</td>
					<td>{toPrettyEuro(year.interestPaid)}</td>
					<td>{toPrettyEuro(year.mortgagePaid)}</td>
					<td>{toPrettyEuro(year.remainingPrincipal)}</td>
				</tr>
				{#if expanded.includes(year.year)}
					{#each year.installments as installment, i (i)}
						<tr class="text-muted">
							<td class="ps-4">{year.firstInstallment + i}</td>
							<td>{toPrettyEuro(installment.principalPaid)}</td>
							<td>{toPrettyEuro(installment.interestPaid)}</td>
							<td>{toPrettyEuro(installment.mortgagePaid)}</td>
							<td>{toPrettyEuro(installment.remainingPrincipal)}</td>
						</tr>
					{/each}
				{/if}
			{/each}
		</tbody>
	</Table>
</div>

<style>
	thead {
		top: 0;
		z-index: 1;
	}
	div {
		max-height: 50em;
		overflow: auto;
	}
</style>
