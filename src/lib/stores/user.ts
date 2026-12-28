import type { User } from '#lib/types';
import { persistedStore } from './persisted';

export const defaultValue: User = {
	age: 25
};

export const user = persistedStore<User>('user', defaultValue);
