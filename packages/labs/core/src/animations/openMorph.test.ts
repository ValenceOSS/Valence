import { describe, expect, it, vi } from 'vitest';
import { openMorph } from './openMorph';

describe('openMorph', () => {
  it('grows the popup out of its trigger', () => {
    const el = document.createElement('div');
    const trigger = document.createElement('button');
    const animate = vi.spyOn(el, 'animate');
    openMorph(el, trigger);
    expect(animate.mock.calls[0]?.[0]).toHaveLength(3);
  });
});
