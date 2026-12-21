import { describe, expect, it } from 'vitest';
import { cardStyles } from './cardStyles';

describe('cardStyles', () => {
  it('keeps the hook other surfaces reach for', () => {
    expect(cardStyles().split(' ')).toContain('v-card');
  });
});
