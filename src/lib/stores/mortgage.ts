import { PeriodType } from '#lib/enums';
import type { Mortgage } from '#lib/types';
import { persistedStore } from './persisted';

export const defaultValue: Mortgage = {
	total: 136_000,
	period: PeriodType.YEARS,
	time: 30,
	taeg: 3.38
};

export const mortgage = persistedStore<Mortgage>('mortgage', defaultValue);
