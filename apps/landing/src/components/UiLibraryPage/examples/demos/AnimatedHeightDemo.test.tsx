import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { AnimatedHeightDemo } from './AnimatedHeightDemo';

describe('AnimatedHeightDemo', () => {
  it('shows more of the card, and less again', async () => {
    render(<AnimatedHeightDemo />);

    await userEvent.click(screen.getByRole('button', { name: 'Show more' }));

    expect(screen.getByText(/Its guide is read with it/u)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Show less' }));

    expect(screen.queryByText(/Its guide is read with it/u)).not.toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AnimatedHeightDemo.displayName).toBe('AnimatedHeightDemo');
  });
});
