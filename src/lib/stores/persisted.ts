import { browser } from '$app/env';
import { writable, type Writable } from 'svelte/store';

export type PersistedStore<T> = Writable<T> & { restore: () => void };

/**
 * A store saved to localStorage under `key`.
 *
 * The saved value is applied by `restore()` (call it once the app is mounted),
 * not at creation, so the first client render matches the prerendered HTML.
 * Nothing is written before `restore()`, otherwise the defaults would
 * overwrite what the user saved.
 */
export const persistedStore = <T extends object>(key: string, defaults: T): PersistedStore<T> => {
	const store = writable<T>(defaults);
	let restored = !browser;

	store.subscribe((value) => {
		if (browser && restored) {
			try {
				window.localStorage.setItem(key, JSON.stringify(value));
			} catch {
				// storage unavailable or full: keep working without persistence
			}
		}
	});

	const restore = () => {
		if (!browser || restored) return;
		restored = true;
		try {
			const saved = JSON.parse(window.localStorage.getItem(key) ?? 'null');
			if (saved && typeof saved === 'object') {
				// Keep only known keys whose type matches the defaults
				const valid = Object.fromEntries(
					Object.entries(saved).filter(
						([k, v]) =>
							k in defaults &&
							typeof v === typeof defaults[k as keyof T] &&
							(typeof v !== 'number' || Number.isFinite(v))
					)
				);
				store.set({ ...defaults, ...valid });
			}
		} catch {
			// corrupted JSON: ignore and keep defaults
		}
	};

	return { ...store, restore };
};
