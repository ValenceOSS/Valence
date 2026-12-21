import { PASSKEYS } from './PASSKEYS';

describe('PASSKEYS', () => {
  it('keeps the passkeys under the account', () => {
    expect(PASSKEYS).toEqual(['account', 'passkeys']);
  });
});
