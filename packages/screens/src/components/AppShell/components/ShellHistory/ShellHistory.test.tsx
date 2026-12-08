import { createMemoryHistory } from '@tanstack/react-router';
import { act, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ShellHistory } from './ShellHistory';

describe('ShellHistory', () => {
  it('goes back and forward through the history, dimming a way with nowhere to go', () => {
    const history = createMemoryHistory({ initialEntries: ['/'] });

    render(<ShellHistory history={history} />);

    expect(screen.getByRole('button', { name: 'Go back' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Go forward' })).toBeDisabled();

    act(() => {
      history.push('/music');
    });

    expect(screen.getByRole('button', { name: 'Go back' })).toBeEnabled();

    act(() => {
      history.back();
    });

    expect(screen.getByRole('button', { name: 'Go forward' })).toBeEnabled();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ShellHistory.displayName).toBe('ShellHistory');
  });
});
