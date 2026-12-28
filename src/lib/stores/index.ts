import { get, type Readable } from 'svelte/store';
import { activeLaws } from './active-laws';
import { house } from './house';
import { mortgage } from './mortgage';
import { user } from './user';

export const stores = { user, house, mortgage, activeLaws };

/** Current value of every persisted store, keyed by its storage key. */
export const snapshot = (): Record<string, unknown> =>
	Object.fromEntries(
		Object.entries(stores).map(([key, store]) => [key, get(store as Readable<unknown>)])
	);

/** Restores every store, preferring `shared` (from a share link) over localStorage. */
export const restoreAll = (shared: Record<string, unknown> = {}) => {
	for (const [key, store] of Object.entries(stores)) store.restore(shared[key]);
};
