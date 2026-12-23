import { describe, expect, it } from 'vitest';
import { CARD_PRESS } from './CARD_PRESS';

describe('CARD_PRESS', () => {
  it('sinks a card a little when pressed', () => {
    expect(CARD_PRESS).toEqual({ scale: 0.985 });
  });
});
