import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SeeAllButton } from './SeeAllButton';

describe('SeeAllButton', () => {
  it('shows the whole list, read out with what it holds', async () => {
    const onOpen = vi.fn();
    render(<SeeAllButton of="Trending films" onOpen={onOpen} />);
    await userEvent.click(screen.getByRole('button', { name: 'See all of trending films' }));
    expect(onOpen).toHaveBeenCalledOnce();
  });

  it('says only see all where it is not told what', () => {
    render(<SeeAllButton onOpen={() => {}} />);
    expect(screen.getByRole('button', { name: 'See all' })).toBeInTheDocument();
  });

  it('has a display name', () => {
    expect(SeeAllButton.displayName).toBe('SeeAllButton');
  });
});
