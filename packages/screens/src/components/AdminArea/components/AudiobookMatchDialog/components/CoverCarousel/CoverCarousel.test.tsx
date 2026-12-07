import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CoverCarousel } from './CoverCarousel';

const CHOICES = ['own', 'this', 'other'].map((key) => ({
  key,
  src: `https://images.example/${key}.jpg`,
  caption: `Caption ${key}`,
  label: `Cover ${key}`,
}));

/**
 * Draws the carousel with one cover chosen.
 *
 * @param chosen - The cover chosen.
 * @returns The spy told what is chosen next.
 */
const draw = (chosen: string) => {
  const onChoose = vi.fn();

  render(<CoverCarousel label="Cover" choices={CHOICES} chosen={chosen} onChoose={onChoose} />);

  return onChoose;
};

describe('CoverCarousel', () => {
  it('marks the cover chosen, and says whose each is', () => {
    draw('this');

    expect(screen.getByRole('button', { name: 'Cover this' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Cover own' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(screen.getByText('Caption other')).toBeInTheDocument();
  });

  it('chooses a cover pressed', async () => {
    const onChoose = draw('own');

    await userEvent.click(screen.getByRole('button', { name: 'Cover other' }));

    expect(onChoose).toHaveBeenCalledWith('other');
  });

  it('steps to the cover either side by its arrows, which stop at the ends', async () => {
    const onChoose = draw('own');

    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();

    await userEvent.click(screen.getByRole('button', { name: 'Next' }));

    expect(onChoose).toHaveBeenCalledWith('this');
  });

  it('steps by the arrow keys', async () => {
    const onChoose = draw('this');

    screen.getByRole('button', { name: 'Cover this' }).focus();
    await userEvent.keyboard('{ArrowLeft}');

    expect(onChoose).toHaveBeenCalledWith('own');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(CoverCarousel.displayName).toBe('CoverCarousel');
  });
});
