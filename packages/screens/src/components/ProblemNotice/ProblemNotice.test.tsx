import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ProblemNotice } from './ProblemNotice';

describe('ProblemNotice', () => {
  it('says it stopped working where nothing more is known', () => {
    render(<ProblemNotice size="section" message={null} onTryAgain={() => {}} />);

    expect(screen.getByRole('alert')).toHaveTextContent('This page stopped working');
  });

  it('says why, by what kind of failure it was', () => {
    render(
      <ProblemNotice size="page" message="TypeError: Failed to fetch" onTryAgain={() => {}} />,
    );

    expect(screen.getByRole('alert').textContent).toMatch(/Can[\u0027\u2019]t reach Valence/u);
  });

  it('tries again when asked', async () => {
    const onTryAgain = vi.fn();

    render(<ProblemNotice size="compact" message={null} onTryAgain={onTryAgain} />);
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(onTryAgain).toHaveBeenCalledOnce();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ProblemNotice.displayName).toBe('ProblemNotice');
  });
});
