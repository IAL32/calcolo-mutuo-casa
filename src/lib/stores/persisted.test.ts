import { describe, expect, it } from 'vitest';
import { sanitize } from './persisted';

const defaults = { age: 25, ok: true, name: 'x' };

describe('sanitize', () => {
	it('keeps valid known keys and fills the rest with defaults', () => {
		expect(sanitize({ age: 30 }, defaults)).toEqual({ age: 30, ok: true, name: 'x' });
	});

	it('drops unknown keys, wrong types and non-finite numbers', () => {
		expect(sanitize({ age: 'x', ok: 1, evil: 1, name: 'y' }, defaults)).toEqual({
			age: 25,
			ok: true,
			name: 'y'
		});
		expect(sanitize({ age: NaN }, defaults).age).toBe(25);
	});

	it('returns the defaults for non-objects', () => {
		for (const value of [null, undefined, 5, 'a', [1]]) {
			expect(sanitize(value, defaults)).toEqual(defaults);
		}
	});
});
