import { PeriodType, PurposeType, SellerType } from './enums';
import type {
	ActiveLaws,
	House,
	HouseSaleCosts,
	Mortgage,
	MortgageCosts,
	MortgagePlan
} from './types';

// Constants
//
// Reference values used for the estimate. They come from the Italian rules for buying a
// home ("prima casa" / "seconda casa") and from typical market costs; they are NOT
// authoritative, so keep them in this block and update LAST_REVIEWED when you change them.
// Official source for taxes: Agenzia delle Entrate (https://www.agenziaentrate.gov.it).

/** Date (YYYY-MM-DD) the constants below were last reviewed. Shown in the UI. */
export const LAST_REVIEWED = '2026-12-28';

/** IVA applied to realtor and broker fees (%). */
const VAT = 22;

// --- Imposta di registro (registry tax), purchase from a private seller
/** Cadastral value = rendita catastale x 1.05 (revaluation) x 110 (prima casa) = x 115.5. */
const HOUSE_YIELD_CONSTANT = 115.5;
/** Same as above for a second home: 1.05 x 120. */
const SECOND_HOUSE_YIELD_CONSTANT = 126;
const REGISTRY_TAX_FIRST_HOUSE = 0.02;
const REGISTRY_TAX_SECOND_HOUSE = 0.09;
/** The registry tax can never be lower than this amount (EUR). */
const REGISTRY_TAX_MINIMUM = 1000;
/** Fixed registry tax when buying from a company (the VAT applies instead). */
const REGISTRY_TAX_COMPANY = 200;

// --- Imposta ipotecaria / catastale (flat amounts, EUR)
const MORTGAGE_TAX_PRIVATE = 50;
const MORTGAGE_TAX_COMPANY = 200;
const LAND_REGISTRY_TAX_PRIVATE = 50;
const LAND_REGISTRY_TAX_COMPANY = 200;

// --- IVA on the purchase from a company
const SALE_VAT_FIRST_HOUSE = 0.04;
const SALE_VAT_SECOND_HOUSE = 0.1;

// --- Imposta sostitutiva on the mortgage
const ALTERNATE_TAX_FIRST_HOUSE = 0.0025;
const ALTERNATE_TAX_SECOND_HOUSE = 0.02;

// --- Estimated service costs (EUR)
const HOUSE_SALE_NOTARY_COST = 1800;
const MORTGAGE_NOTARY_COST = 2400;
const OPENING_MORTGAGE_COST = 250;
const HOUSE_EXAMINATION_COST = 250;

/**
 * From: https://superuser.com/a/871411/1473069
 * PMT = (Pv*R) / [1 - (1 + R)^(-n)]
 *  where
 * Pv = Present Value (starting value of the loan)
 * APR = Annual Percentage Rate
 * R = Periodic Interest Rate = APR/number of interest periods per year
 * n = Total number of interest periods (interest periods per year * number of years)
 */
const pmt_ = (
	periodicInterestRate: number, // R
	totalNOfInterestPeriods: number, // n
	presentValue: number // Pv
): number => {
	if (!(totalNOfInterestPeriods > 0) || !Number.isFinite(presentValue)) return 0;
	// Interest-free loan: the formula below would divide by zero
	if (!periodicInterestRate) return presentValue / totalNOfInterestPeriods;
	return (
		(presentValue * periodicInterestRate) /
		(1 - Math.pow(1 + periodicInterestRate, -totalNOfInterestPeriods))
	);
};

/**
 *
 * IPMT = PMT + (1+APR)^(n-1) * (Pv * APR - PMT)
 *  where
 * Pv = Present Value (starting value of the loan)
 * APR = Annual Percentage Rate
 * n = Interest period in question
 */
const ipmt_ = (
	pmt: number,
	presentValue: number,
	annualPercenRate: number,
	interestPeriod: number
) => {
	return (
		pmt +
		Math.pow(1 + annualPercenRate, interestPeriod - 1) * (presentValue * annualPercenRate - pmt)
	);
};

/**
 * Installments are always monthly: the TAN is an annual rate, so the periodic
 * rate is TAN / 12 whether the duration is expressed in months or in years.
 */
const monthlyRate = (mortgageData: Mortgage): number => Number(mortgageData.tan) / 100 / 12;

/** Total number of monthly installments (0 when the duration is not valid). */
const numberOfInstallments = (mortgageData: Mortgage): number => {
	const time = Number(mortgageData.time);
	if (!Number.isFinite(time) || time <= 0) return 0;
	return Math.floor(mortgageData.period === PeriodType.MONTHS ? time : time * 12);
};

/**
 * Calculates the monthly mortgage installment according to the input mortgage information.
 * @param mortgageData Mortgage data
 * @returns number Amount of the monthly installment
 */
export const calculateMortgage = (mortgageData: Mortgage): number => {
	return pmt_(
		monthlyRate(mortgageData),
		numberOfInstallments(mortgageData),
		Number(mortgageData.total)
	);
};

export const calculateMortgageTotal = (mortgageData: Mortgage): number => {
	const installments = numberOfInstallments(mortgageData);
	// No valid duration: nothing is repaid, so there are no interest costs either
	if (installments === 0) return Number(mortgageData.total);
	return calculateMortgage(mortgageData) * installments;
};

export const calculate_principal_paid_amount = (
	mortgageData: Mortgage,
	interestPeriod: number
): number => {
	const pmt = calculateMortgage(mortgageData);

	return pmt - calculate_interest_paid_amount(mortgageData, interestPeriod);
};

export const calculate_interest_paid_amount = (
	mortgagedata: Mortgage,
	interestPeriod: number
): number => {
	const pmt = calculateMortgage(mortgagedata);

	return ipmt_(pmt, Number(mortgagedata.total), monthlyRate(mortgagedata), interestPeriod);
};

export const calculateMortgagePlan = (mortgageData: Mortgage): MortgagePlan[] => {
	const installment = calculateMortgage(mortgageData);
	const rate = monthlyRate(mortgageData);
	let remainingPrincipal = Number(mortgageData.total);

	return Array.from({ length: numberOfInstallments(mortgageData) }, () => {
		const interestPaid = remainingPrincipal * rate;
		const principalPaid = installment - interestPaid;
		remainingPrincipal -= principalPaid;
		return { principalPaid, interestPaid, mortgagePaid: installment, remainingPrincipal };
	});
};

/** One year (12 installments) of the amortization plan. */
export interface MortgagePlanYear {
	year: number;
	/** 1-based number of the first installment of the year */
	firstInstallment: number;
	installments: MortgagePlan[];
	principalPaid: number;
	interestPaid: number;
	mortgagePaid: number;
	remainingPrincipal: number;
}

/** Groups the monthly plan by year, with the totals of each year. */
export const groupMortgagePlanByYear = (plan: MortgagePlan[]): MortgagePlanYear[] => {
	const years: MortgagePlanYear[] = [];
	for (let start = 0; start < plan.length; start += 12) {
		const installments = plan.slice(start, start + 12);
		const sum = (key: 'principalPaid' | 'interestPaid' | 'mortgagePaid') =>
			installments.reduce((total, p) => total + p[key], 0);
		years.push({
			year: start / 12 + 1,
			firstInstallment: start + 1,
			installments,
			principalPaid: sum('principalPaid'),
			interestPaid: sum('interestPaid'),
			mortgagePaid: sum('mortgagePaid'),
			remainingPrincipal: installments[installments.length - 1].remainingPrincipal
		});
	}
	return years;
};

export const calculate_realtor_cost = (
	useRealtor: boolean,
	realtorFee: number,
	houseValue: number
): number => {
	if (!useRealtor) return 0;
	const flatPrice = (realtorFee / 100) * houseValue;
	const realtorVAT = flatPrice * (VAT / 100);
	const netPrice = flatPrice + realtorVAT;
	return netPrice;
};

export const calculate_broker_cost = (
	useBroker: boolean,
	brokerFee: number,
	mortgageValue: number
): number => {
	if (!useBroker) return 0;
	const flatPrice = (brokerFee / 100) * mortgageValue;
	const brokerVAT = flatPrice * (VAT / 100);
	const netPrice = flatPrice + brokerVAT;
	return netPrice;
};

export const calculate_registry_cost = (
	activeLaws: ActiveLaws,
	houseYield: number,
	purpose: PurposeType,
	seller: SellerType
): number => {
	if (activeLaws.dl_73_2021) {
		return 0;
	}

	if (seller === SellerType.COMPANY) {
		return REGISTRY_TAX_COMPANY;
	}

	const rate =
		purpose === PurposeType.FIRST_HOUSE ? REGISTRY_TAX_FIRST_HOUSE : REGISTRY_TAX_SECOND_HOUSE;
	const yieldConstant =
		purpose === PurposeType.FIRST_HOUSE ? HOUSE_YIELD_CONSTANT : SECOND_HOUSE_YIELD_CONSTANT;

	return Math.max(houseYield * yieldConstant * rate, REGISTRY_TAX_MINIMUM);
};

export const calculate_house_land_registry_value = (houseYield: number): number => {
	return houseYield * HOUSE_YIELD_CONSTANT;
};

export const calculate_mortgage_tax = (activeLaws: ActiveLaws, seller: SellerType): number => {
	if (activeLaws.dl_73_2021) {
		return 0;
	}

	return seller === SellerType.PRIVATE ? MORTGAGE_TAX_PRIVATE : MORTGAGE_TAX_COMPANY;
};

export const calculate_land_registry_tax = (activeLaws: ActiveLaws, seller: SellerType): number => {
	if (activeLaws.dl_73_2021) {
		return 0;
	}

	return seller === SellerType.PRIVATE ? LAND_REGISTRY_TAX_PRIVATE : LAND_REGISTRY_TAX_COMPANY;
};

export const calculate_house_sale_vat = (
	houseValue: number,
	purpose: PurposeType,
	seller: SellerType
): number => {
	if (seller === SellerType.PRIVATE) {
		return 0;
	}

	if (purpose === PurposeType.FIRST_HOUSE) {
		return houseValue * SALE_VAT_FIRST_HOUSE;
	}

	return houseValue * SALE_VAT_SECOND_HOUSE;
};

export const calculate_mortgage_alternate_tax = (
	activeLaws: ActiveLaws,
	houseValue: number,
	purpose: PurposeType
): number => {
	if (activeLaws.dl_73_2021) {
		return 0;
	}

	return purpose === PurposeType.FIRST_HOUSE
		? houseValue * ALTERNATE_TAX_FIRST_HOUSE
		: houseValue * ALTERNATE_TAX_SECOND_HOUSE;
};

export const calculateHouseSaleCosts = (activeLaws: ActiveLaws, house: House): HouseSaleCosts => {
	const houseSaleCosts: HouseSaleCosts = {
		realtor: calculate_realtor_cost(house.useRealtor, house.realtorFee, house.totalPrice),
		registry: calculate_registry_cost(activeLaws, house.yield, house.purpose, house.seller),
		mortgageTax: calculate_mortgage_tax(activeLaws, house.seller),
		landRegistryTax: calculate_land_registry_tax(activeLaws, house.seller),
		vat: calculate_house_sale_vat(house.totalPrice, house.purpose, house.seller),
		notary: HOUSE_SALE_NOTARY_COST,

		total: 0
	};

	houseSaleCosts.total =
		houseSaleCosts.realtor +
		houseSaleCosts.registry +
		houseSaleCosts.mortgageTax +
		houseSaleCosts.vat +
		houseSaleCosts.notary +
		houseSaleCosts.landRegistryTax;

	return houseSaleCosts;
};

export const calculateMortgageCosts = (
	activeLaws: ActiveLaws,
	house: House,
	mortgage: Mortgage
): MortgageCosts => {
	const mortgageCosts: MortgageCosts = {
		openingMortgage: OPENING_MORTGAGE_COST,
		houseExamination: HOUSE_EXAMINATION_COST,
		alternateTax: calculate_mortgage_alternate_tax(activeLaws, house.totalPrice, house.purpose),
		notary: MORTGAGE_NOTARY_COST,
		broker: calculate_broker_cost(house.useBroker, house.brokerFee, mortgage.total),

		total: 0
	};

	mortgageCosts.total =
		mortgageCosts.openingMortgage +
		mortgageCosts.houseExamination +
		mortgageCosts.alternateTax +
		mortgageCosts.notary +
		mortgageCosts.broker;

	return mortgageCosts;
};
