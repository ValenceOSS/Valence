import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ResultsSection } from './ResultsSection';

describe('ResultsSection', () => {
  it('names its results by their heading', () => {
    render(
      <ResultsSection title="Films">
        <p>Alien</p>
      </ResultsSection>,
    );

    expect(screen.getByRole('region', { name: 'Films' })).toHaveTextContent('Alien');
  });

  it('offers to show only its kind when asked to', async () => {
    const onSeeAll = vi.fn();

    render(
      <ResultsSection title="Films" onSeeAll={onSeeAll}>
        <p>Alien</p>
      </ResultsSection>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'See all' }));

    expect(onSeeAll).toHaveBeenCalledOnce();
  });

  it('offers nothing more without a way to narrow', () => {
    render(
      <ResultsSection title="Films">
        <p>Alien</p>
      </ResultsSection>,
    );

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
