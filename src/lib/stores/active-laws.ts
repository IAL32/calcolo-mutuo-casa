import type { ActiveLaws } from '#lib/types';
import { persistedStore } from './persisted';

export const defaultValue: ActiveLaws = {
	dl_73_2021: false // the DL is not active anymore
};

export const activeLaws = persistedStore<ActiveLaws>('activeLaws', defaultValue);
