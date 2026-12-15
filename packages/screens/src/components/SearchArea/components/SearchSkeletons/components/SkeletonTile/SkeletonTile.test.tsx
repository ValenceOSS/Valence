import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SkeletonTile } from './SkeletonTile';

describe('SkeletonTile', () => {
  it('holds a cover and two lines of caption', () => {
    const { container } = render(<SkeletonTile cover="size-24" />);

    expect(container.firstElementChild?.children).toHaveLength(3);
  });

  it('centres its caption under a round cover', () => {
    const { container } = render(<SkeletonTile cover="size-24" isRound />);

    expect(container.firstElementChild).toHaveClass('items-center');
  });
});
