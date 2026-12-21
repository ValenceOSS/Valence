import { describe, expect, it } from 'vitest';
import { PIN_DIGITS } from './PIN_DIGITS';

describe('PIN_DIGITS', () => {
  it('makes a PIN four digits long', () => {
    expect(PIN_DIGITS).toBe(4);
  });
});
