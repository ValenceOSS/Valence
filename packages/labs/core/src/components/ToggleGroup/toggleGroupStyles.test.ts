import { describe, expect, it } from 'vitest';
import { toggleGroupStyles } from './toggleGroupStyles';

describe('toggleGroupStyles', () => {
  it('keeps the hook other rules reach for', () => {
    expect(toggleGroupStyles().split(' ')).toContain('v-toggle-group');
  });

  it('sinks a card-toned row into a darker track', () => {
    expect(toggleGroupStyles()).toContain(
      'data-[tone=card]:bg-[color-mix(in_oklab,var(--color-surface)_30%,transparent)]',
    );
  });
});
