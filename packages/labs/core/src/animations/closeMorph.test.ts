import { describe, expect, it, vi } from 'vitest';
import { closeMorph } from './closeMorph';

describe('closeMorph', () => {
  it('shrinks the popup back into its trigger', () => {
    const el = document.createElement('div');
    const trigger = document.createElement('button');
    const animate = vi.spyOn(el, 'animate');
    closeMorph(el, trigger);
    expect(animate.mock.calls[0]?.[0]).toHaveLength(3);
  });
});
