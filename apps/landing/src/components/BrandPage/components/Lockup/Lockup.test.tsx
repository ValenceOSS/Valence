import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Lockup } from './Lockup';

describe('Lockup', () => {
  it('sets the name beside the mark, standing on one baseline a quarter of the type apart', () => {
    const { container } = render(<Lockup markColour="#315EF1" wordColour="#FFFFFF" />);

    expect(screen.getByText('Valence')).toBeInTheDocument();
    expect(container.firstElementChild).toHaveClass('items-baseline', 'gap-[0.25em]');
  });

  it('draws the mark and the name each in their own colour', () => {
    const { container } = render(<Lockup markColour="#315EF1" wordColour="#1E1E20" />);
    const [mark, word] = [...(container.firstElementChild?.children ?? [])];

    expect(mark).toHaveStyle({ color: '#315EF1' });
    expect(word).toHaveStyle({ color: '#1E1E20' });
  });

  it('stands the mark over the name when stacked', () => {
    const { container } = render(<Lockup markColour="#315EF1" wordColour="#FFFFFF" isStacked />);

    expect(container.firstElementChild).toHaveClass('flex-col', 'items-center');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(Lockup.displayName).toBe('Lockup');
  });
});
