const PARAM = 's';

const toBase64Url = (text: string) =>
	btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

const fromBase64Url = (text: string) => atob(text.replace(/-/g, '+').replace(/_/g, '/'));

/** Encodes the app state in a URL hash such as `#s=eyJ...` (never sent to a server). */
export const encodeState = (state: Record<string, unknown>): string =>
	`#${PARAM}=${toBase64Url(JSON.stringify(state))}`;

/** Reads the state back from a URL hash; returns undefined if absent or invalid. */
export const decodeState = (hash: string): Record<string, unknown> | undefined => {
	const value = new URLSearchParams(hash.replace(/^#/, '')).get(PARAM);
	if (!value) return undefined;
	try {
		const state = JSON.parse(fromBase64Url(value));
		return state && typeof state === 'object' && !Array.isArray(state) ? state : undefined;
	} catch {
		return undefined;
	}
};
