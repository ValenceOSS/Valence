import { describe, expect, it } from 'vitest';
import { skeletonStyles } from './skeletonStyles';

describe('skeletonStyles', () => {
  it('shines across, and only breathes when motion is reduced', () => {
    const card = skeletonStyles({ shape: 'card' });
    expect(card).toContain('animate-[v-skeleton-shine');
    expect(card).toContain('motion-reduce:animate-[v-skeleton-breathe');
  });

  it('rounds into a circle for a picture', () => {
    expect(skeletonStyles({ shape: 'round' })).toContain('aspect-square');
  });
});
