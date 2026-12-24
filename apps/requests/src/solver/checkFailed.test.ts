import { describe, expect, it } from 'vitest';
import { sayVerbatim } from '@ValenceI18n/sayVerbatim';
import { checkFailed } from './checkFailed';

describe('checkFailed', () => {
  it('carries a pause, so its indexer rests from the first', () => {
    expect(checkFailed(sayVerbatim('Timed out'))).toMatchObject({
      message: 'Timed out',
      problemCode: 'CloudflareCheckFailed',
      pause: { ms: 60_000, isExact: false },
    });
  });
});
