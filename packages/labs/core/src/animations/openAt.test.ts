import { describe, expect, it, vi } from 'vitest';
import { openAt } from './openAt';

describe('openAt', () => {
  it('grows the popup out of a point', () => {
    const el = document.createElement('div');
    const animate = vi.spyOn(el, 'animate');
    openAt(el, 10, 10);
    expect(animate.mock.calls[0]?.[0]).toHaveLength(3);
  });
});
