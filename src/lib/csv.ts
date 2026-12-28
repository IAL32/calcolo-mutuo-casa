import type { MortgagePlan } from './types';

const number = (value: number) => value.toFixed(2).replace('.', ',');

/**
 * Amortization plan as CSV for Italian spreadsheets: `;` separator, `,` decimals.
 */
export const planToCsv = (plan: MortgagePlan[]): string => {
	const rows = plan.map((p, i) =>
		[i + 1, p.principalPaid, p.interestPaid, p.mortgagePaid, p.remainingPrincipal]
			.map((v, c) => (c === 0 ? String(v) : number(Math.abs(v) < 0.005 ? 0 : v)))
			.join(';')
	);
	return ['Rata;Quota capitale;Quota interessi;Rata totale;Debito residuo', ...rows].join('\r\n');
};
