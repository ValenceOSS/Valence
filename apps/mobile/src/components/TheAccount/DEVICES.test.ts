import { DEVICES } from './DEVICES';

describe('DEVICES', () => {
  it('keeps the devices signed in under the account', () => {
    expect(DEVICES).toEqual(['account', 'devices']);
  });
});
