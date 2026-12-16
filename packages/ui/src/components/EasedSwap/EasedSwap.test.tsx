import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EasedSwap } from './EasedSwap';

describe('EasedSwap', () => {
  it('shows what it holds, and lets what it swaps out go out of reach', async () => {
    const { rerender } = render(
      <EasedSwap showing="button">
        <p>Add a profile</p>
      </EasedSwap>,
    );

    expect(screen.getByText('Add a profile')).toBeInTheDocument();

    rerender(
      <EasedSwap showing="form">
        <p>Name</p>
      </EasedSwap>,
    );

    expect(screen.getByText('Name').closest('[data-eased-swap-face]')).not.toHaveAttribute('inert');
    await waitFor(() => {
      expect(screen.queryByText('Add a profile')).not.toBeInTheDocument();
    });
  });

  it('keeps what it holds when nothing is swapped', () => {
    const { rerender } = render(
      <EasedSwap showing="form">
        <p>Sam</p>
      </EasedSwap>,
    );

    rerender(
      <EasedSwap showing="form">
        <p>Sam and Alex</p>
      </EasedSwap>,
    );

    expect(screen.getByText('Sam and Alex')).toBeInTheDocument();
    expect(document.querySelectorAll('[data-eased-swap-face]')).toHaveLength(1);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(EasedSwap.displayName).toBe('EasedSwap');
  });
});
