import { describe, expect, it, vi } from 'vitest';
import { closeAt } from './closeAt';

describe('closeAt', () => {
  it('shrinks the popup back into its point', () => {
    const el = document.createElement('div');
    const animate = vi.spyOn(el, 'animate');
    closeAt(el, 10, 10);
    expect(animate.mock.calls[0]?.[0]).toHaveLength(3);
  });
});
