import type { AccountPageId } from '@ValenceTv/screens/Account/AccountPageId';

describe('AccountPageId', () => {
  it('names each page of the account once', () => {
    const pages = [
      'requests',
      'calendar',
      'history',
      'statistics',
      'appearance',
      'playback',
      'homePage',
    ] as const satisfies readonly AccountPageId[];

    expect(new Set(pages).size).toBe(pages.length);
  });
});
