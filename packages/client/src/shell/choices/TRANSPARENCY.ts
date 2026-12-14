import type { StoredChoice } from './StoredChoice';

const TRANSPARENCY = {
  key: 'valence.transparency',
  values: ['system', 'full', 'reduced'],
  fallback: 'system',
} as const satisfies StoredChoice<'system' | 'full' | 'reduced'>;

export { TRANSPARENCY };
