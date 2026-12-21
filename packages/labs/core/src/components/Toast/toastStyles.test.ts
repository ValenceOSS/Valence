import { describe, expect, it } from 'vitest';
import { toastStyles } from './toastStyles';

describe('toastStyles', () => {
  it('stops the toast following the finger with a delay while it is swiped', () => {
    expect(toastStyles()).toContain('data-swiping:[transition:none]');
  });
});
