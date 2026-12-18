import { describe, expect, it } from 'vitest';
import { spinnerTurnStyles } from './spinnerTurnStyles';

describe('spinnerTurnStyles', () => {
  it('turns slowly while waiting and stops once the amount is known', () => {
    expect(spinnerTurnStyles({ motion: 'pending' })).toContain('6s');
    expect(spinnerTurnStyles({ motion: 'known' })).toContain('animate-none');
  });

  it('holds still, paused, once it has ended', () => {
    expect(spinnerTurnStyles({ motion: 'still' })).toContain('paused');
  });
});
