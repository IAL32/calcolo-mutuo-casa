import { describe, expect, it } from 'vitest';
import { planToCsv } from './csv';
import { decodeState, encodeState } from './share';

describe('share link', () => {
	it('round-trips the state', () => {
		const state = { house: { totalPrice: 200_000, useRealtor: true }, user: { age: 30 } };
		expect(decodeState(encodeState(state))).toEqual(state);
	});

	it('ignores missing or garbage hashes', () => {
		for (const hash of ['', '#', '#s=', '#s=%%%', '#s=bm90LWpzb24', '#x=1', '#s=W10']) {
			expect(decodeState(hash)).toBeUndefined();
		}
	});
});

describe('csv export', () => {
	it('uses ; separators and decimal commas', () => {
		const csv = planToCsv([
			{ principalPaid: 100.5, interestPaid: 20, mortgagePaid: 120.5, remainingPrincipal: 900 }
		]);
		expect(csv.split('\r\n')).toEqual([
			'Rata;Quota capitale;Quota interessi;Rata totale;Debito residuo',
			'1;100,50;20,00;120,50;900,00'
		]);
	});

	it('does not print -0,00 for the last remaining principal', () => {
		const csv = planToCsv([
			{ principalPaid: 1, interestPaid: 1, mortgagePaid: 2, remainingPrincipal: -1e-9 }
		]);
		expect(csv.endsWith(';0,00')).toBe(true);
	});
});
