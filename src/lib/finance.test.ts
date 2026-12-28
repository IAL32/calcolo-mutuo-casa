import { describe, expect, it } from 'vitest';
import { PeriodType, PurposeType, SellerType } from './enums';
import {
	calculateHouseSaleCosts,
	calculateMortgage,
	calculateMortgageCosts,
	calculateMortgagePlan,
	calculateMortgageTotal,
	groupMortgagePlanByYear,
	calculate_broker_cost,
	calculate_interest_paid_amount,
	calculate_registry_cost,
	calculate_realtor_cost
} from './finance';
import type { ActiveLaws, House, Mortgage } from './types';

const noLaws: ActiveLaws = { dl_73_2021: false };

const mortgage = (overrides: Partial<Mortgage> = {}): Mortgage => ({
	total: 136_000,
	period: PeriodType.YEARS,
	time: 30,
	tan: 3.38,
	...overrides
});

const house = (overrides: Partial<House> = {}): House => ({
	totalPrice: 170_000,
	totalSize: 50,
	seller: SellerType.PRIVATE,
	purpose: PurposeType.FIRST_HOUSE,
	yield: 350,
	useRealtor: true,
	realtorFee: 3,
	useBroker: false,
	brokerFee: 1,
	...overrides
});

describe('mortgage installment', () => {
	it('matches the known value for 136k at 3.38% over 30 years', () => {
		expect(calculateMortgage(mortgage())).toBeCloseTo(601.63, 2);
	});

	it('is the same for 360 months as for 30 years', () => {
		const years = calculateMortgage(mortgage());
		const months = calculateMortgage(mortgage({ period: PeriodType.MONTHS, time: 360 }));
		expect(months).toBeCloseTo(years, 8);
	});

	it('splits the principal evenly when the rate is 0', () => {
		expect(calculateMortgage(mortgage({ tan: 0, time: 10 }))).toBeCloseTo(136_000 / 120, 8);
		expect(calculateMortgageTotal(mortgage({ tan: 0 })) - 136_000).toBeCloseTo(0, 6);
	});

	it('does not break with an invalid duration', () => {
		for (const time of [0, -5, NaN, null as unknown as number]) {
			const m = mortgage({ time });
			expect(calculateMortgage(m)).toBe(0);
			expect(calculateMortgagePlan(m)).toEqual([]);
			expect(calculateMortgageTotal(m)).toBe(136_000);
		}
	});

	it('accepts numbers stored as strings', () => {
		expect(calculateMortgage(mortgage({ total: '136000' as unknown as number }))).toBeCloseTo(
			601.63,
			2
		);
	});
});

describe('amortization plan', () => {
	const m = mortgage();
	const plan = calculateMortgagePlan(m);

	it('has one row per monthly installment', () => {
		expect(plan).toHaveLength(360);
		expect(calculateMortgagePlan(mortgage({ period: PeriodType.MONTHS, time: 30 }))).toHaveLength(
			30
		);
	});

	it('repays the whole principal', () => {
		expect(plan.at(-1)!.remainingPrincipal).toBeCloseTo(0, 4);
		expect(plan.reduce((sum, p) => sum + p.principalPaid, 0)).toBeCloseTo(136_000, 4);
	});

	it('pays installment = principal + interest on every row', () => {
		for (const row of plan) {
			expect(row.principalPaid + row.interestPaid).toBeCloseTo(row.mortgagePaid, 8);
		}
	});

	it('agrees with the closed-form interest formula', () => {
		for (const n of [1, 2, 100, 360]) {
			expect(plan[n - 1].interestPaid).toBeCloseTo(calculate_interest_paid_amount(m, n), 6);
		}
	});

	it('total interest equals total paid minus principal', () => {
		const interest = plan.reduce((sum, p) => sum + p.interestPaid, 0);
		expect(interest).toBeCloseTo(calculateMortgageTotal(m) - 136_000, 4);
	});
});

describe('registry tax', () => {
	const registry = (
		yieldValue: number,
		purpose = PurposeType.FIRST_HOUSE,
		seller = SellerType.PRIVATE,
		laws = noLaws
	) => calculate_registry_cost(laws, yieldValue, purpose, seller);

	it('is 2% of the cadastral value for a first home', () => {
		expect(registry(1000)).toBeCloseTo(1000 * 115.5 * 0.02, 6);
	});

	it('is 9% of the cadastral value for a second home', () => {
		expect(registry(1000, PurposeType.SECOND_HOUSE)).toBeCloseTo(1000 * 126 * 0.09, 6);
	});

	it('never goes below the 1000 EUR minimum', () => {
		expect(registry(350)).toBe(1000);
		expect(registry(0)).toBe(1000);
		expect(registry(100, PurposeType.SECOND_HOUSE)).toBe(1134);
		expect(registry(50, PurposeType.SECOND_HOUSE)).toBe(1000);
	});

	it('is a flat 200 EUR when buying from a company, and 0 with DL 73/2021', () => {
		expect(registry(350, PurposeType.FIRST_HOUSE, SellerType.COMPANY)).toBe(200);
		expect(registry(350, PurposeType.FIRST_HOUSE, SellerType.PRIVATE, { dl_73_2021: true })).toBe(
			0
		);
	});
});

describe('fees', () => {
	it('adds 22% VAT to realtor and broker fees', () => {
		expect(calculate_realtor_cost(true, 3, 100_000)).toBeCloseTo(3000 * 1.22, 6);
		expect(calculate_broker_cost(true, 1, 100_000)).toBeCloseTo(1000 * 1.22, 6);
		expect(calculate_realtor_cost(false, 3, 100_000)).toBe(0);
		expect(calculate_broker_cost(false, 1, 100_000)).toBe(0);
	});
});

describe('cost totals', () => {
	it('sums the sale costs (first home, private seller, default house)', () => {
		const costs = calculateHouseSaleCosts(noLaws, house());
		expect(costs.realtor).toBeCloseTo(170_000 * 0.03 * 1.22, 6);
		expect(costs.registry).toBe(1000);
		expect(costs.vat).toBe(0);
		expect(costs.total).toBeCloseTo(
			costs.realtor + costs.registry + costs.mortgageTax + costs.landRegistryTax + 1800,
			6
		);
	});

	it('charges IVA instead of registry tax when buying from a company', () => {
		const costs = calculateHouseSaleCosts(noLaws, house({ seller: SellerType.COMPANY }));
		expect(costs.vat).toBeCloseTo(170_000 * 0.04, 6);
		expect(costs.registry).toBe(200);
	});

	it('sums the mortgage costs, charging the alternate tax on the house price', () => {
		const costs = calculateMortgageCosts(noLaws, house({ useBroker: true }), mortgage());
		expect(costs.alternateTax).toBeCloseTo(170_000 * 0.0025, 6);
		expect(costs.broker).toBeCloseTo(136_000 * 0.01 * 1.22, 6);
		expect(costs.total).toBeCloseTo(250 + 250 + costs.alternateTax + 2400 + costs.broker, 6);
	});
});

describe('yearly grouping', () => {
	it('groups 12 installments per year, with a shorter last year', () => {
		const plan = calculateMortgagePlan(mortgage({ period: PeriodType.MONTHS, time: 30 }));
		const years = groupMortgagePlanByYear(plan);
		expect(years.map((y) => y.installments.length)).toEqual([12, 12, 6]);
		expect(years[2].firstInstallment).toBe(25);
		expect(years.reduce((sum, y) => sum + y.principalPaid, 0)).toBeCloseTo(136_000, 4);
		expect(years[2].remainingPrincipal).toBeCloseTo(0, 4);
	});

	it('is empty for an empty plan', () => {
		expect(groupMortgagePlanByYear([])).toEqual([]);
	});
});
