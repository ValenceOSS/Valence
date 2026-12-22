import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SplashProblem } from './SplashProblem';

describe('SplashProblem', () => {
  it('says what went wrong and why over the whole screen', () => {
    render(
      <SplashProblem
        title="Valence isn’t reachable"
        detail="Check it’s on."
        onTryAgain={() => {}}
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Valence isn’t reachable');
    expect(screen.getByRole('alert')).toHaveTextContent('Check it’s on.');
  });

  it('tries again when asked', async () => {
    const onTryAgain = vi.fn();

    render(<SplashProblem title="Stopped" detail="Try again." onTryAgain={onTryAgain} />);
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(onTryAgain).toHaveBeenCalledOnce();
  });

  it('offers a way elsewhere beside trying again', async () => {
    const onPress = vi.fn();

    render(
      <SplashProblem
        title="Page not found"
        detail="It may have moved."
        action={{ label: 'Go to home page', onPress }}
        onTryAgain={() => {}}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Go to home page' }));

    expect(onPress).toHaveBeenCalledOnce();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(SplashProblem.displayName).toBe('SplashProblem');
  });
});
