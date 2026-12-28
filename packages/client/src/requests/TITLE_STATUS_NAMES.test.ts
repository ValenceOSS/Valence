import { describe, expect, it } from 'vitest';
import { TITLE_STATUS_NAMES } from './TITLE_STATUS_NAMES';

describe('TITLE_STATUS_NAMES', () => {
  it('names every status a Catalogue title can be in', () => {
    expect(TITLE_STATUS_NAMES).toEqual({
      library: 'Available',
      downloading: 'Downloading',
      queued: 'Waiting',
      missing: 'Not found',
      toApprove: 'To approve',
      failed: 'Failed',
      gone: 'Files missing',
      notFollowed: 'Not followed',
    });
  });
});
