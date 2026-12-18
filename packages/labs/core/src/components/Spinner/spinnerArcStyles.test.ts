import { describe, expect, it } from 'vitest';
import { spinnerArcStyles } from './spinnerArcStyles';

describe('spinnerArcStyles', () => {
  it('fills round by the amount done when it is known', () => {
    expect(spinnerArcStyles({ shape: 'known' })).toContain('var(--amount)');
  });

  it('closes the ring when it ends', () => {
    expect(spinnerArcStyles({ shape: 'closed' })).toContain('[stroke-dasharray:1_0]');
  });
});
