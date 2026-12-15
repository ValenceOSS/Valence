import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { HomeFeatures } from './HomeFeatures';

describe('HomeFeatures', () => {
  it('lights the first kind of seven', () => {
    render(<HomeFeatures />);

    expect(screen.getByRole('button', { name: 'Films and shows' })).toHaveAttribute('aria-current');
    expect(screen.getAllByRole('listitem')).toHaveLength(7);
  });

  it('scrolls to a kind when it is pressed', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    render(<HomeFeatures />);

    fireEvent.click(screen.getByRole('button', { name: 'Music' }));

    expect(scrollTo).toHaveBeenCalledTimes(1);
    scrollTo.mockRestore();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(HomeFeatures.displayName).toBe('HomeFeatures');
  });
});
