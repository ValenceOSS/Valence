import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ErrorState } from './ErrorState';

describe('ErrorState', () => {
  it('says what went wrong and tries again', async () => {
    const onTryAgain = vi.fn();
    render(
      <ErrorState
        title="Could not reach the server"
        code="ECONNREFUSED"
        onTryAgain={onTryAgain}
        tryAgainLabel="Try again"
      />,
    );
    expect(screen.getByText('Could not reach the server')).toBeInTheDocument();
    expect(screen.getByText('ECONNREFUSED')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onTryAgain).toHaveBeenCalledOnce();
  });

  it('says it quietly, with its own mark and no alert, and offers nothing to press unless asked', () => {
    const { container } = render(
      <ErrorState quiet title="No downloads yet" detail="Download something from its page." />,
    );
    expect(screen.getByText('No downloads yet')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(container.querySelector('[data-tone=quiet]')).not.toBeNull();
    expect(screen.queryByText('The server may be unreachable.')).not.toBeInTheDocument();
  });

  it('offers a way elsewhere beside trying again', async () => {
    const onPress = vi.fn();
    render(
      <ErrorState
        title="Page not found"
        action={{ label: 'Go to home page', onPress }}
        onTryAgain={() => {}}
        tryAgainLabel="Go back"
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Go to home page' }));
    expect(onPress).toHaveBeenCalledOnce();
    expect(screen.getByRole('button', { name: 'Go back' })).toBeInTheDocument();
  });
});
