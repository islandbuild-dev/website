import type copy from './copy.json';

export type Locale = keyof typeof copy;
export type LandingCopy = (typeof copy)[Locale];
