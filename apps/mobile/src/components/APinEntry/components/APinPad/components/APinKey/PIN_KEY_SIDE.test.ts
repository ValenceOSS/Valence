import { PIN_KEY_SIDE } from './PIN_KEY_SIDE';

describe('PIN_KEY_SIDE', () => {
  it('is how wide a key on the PIN pad is', () => {
    expect(PIN_KEY_SIDE).toBe(72);
  });
});
