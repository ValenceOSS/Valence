import { act, render, screen } from '@testing-library/react';
import { motionValue } from 'motion/react';
import { describe, expect, it, vi } from 'vitest';
import { HeroDots } from './HeroDots';

const NAMES = ['Arrival', 'Dune', 'Heat'];

describe('HeroDots', () => {
  it('fills the current dot as the hero waits to turn', () => {
    const turn = motionValue(0);
    const { container } = render(
      <HeroDots
        count={3}
        page={1}
        names={NAMES}
        label="Featured"
        onPageChange={vi.fn()}
        turn={turn}
      />,
    );
    expect(container.querySelector('[data-filling]')).not.toBeNull();

    act(() => {
      turn.set(0.5);
    });
    expect(container.querySelector('[data-filling] [style]')).toHaveStyle({ scale: '0.5 1' });
  });

  it('fills nothing where the hero stands still', () => {
    const { container } = render(
      <HeroDots count={3} page={0} names={NAMES} label="Featured" onPageChange={vi.fn()} />,
    );
    expect(container.querySelector('[data-filling]')).toBeNull();
    expect(screen.getByRole('button', { name: 'Show Dune' })).toBeInTheDocument();
  });
});
