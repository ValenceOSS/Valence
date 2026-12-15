import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DownloadCard } from './DownloadCard';

describe('DownloadCard', () => {
  it('names itself, says what it is, and holds what it offers', () => {
    render(
      <DownloadCard title="One compose file" description="Your server" mark={<span />}>
        <p>Start it.</p>
      </DownloadCard>,
    );

    const card = screen.getByRole('article', { name: 'One compose file' });

    expect(card).toHaveTextContent('Your server');
    expect(screen.getByRole('heading', { level: 2, name: 'One compose file' })).toBeInTheDocument();
    expect(screen.getByText('Start it.')).toBeInTheDocument();
  });

  it('sits on the light ground when asked, and sets anything beside its heading', () => {
    render(
      <DownloadCard
        title="Phones"
        description="On the go"
        mark={<span />}
        tone="light"
        aside={<p>Aside</p>}
      >
        <span />
      </DownloadCard>,
    );

    expect(screen.getByRole('article', { name: 'Phones' })).toHaveClass('bg-[var(--home-light)]');
    expect(screen.getByText('Aside')).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(DownloadCard.displayName).toBe('DownloadCard');
  });
});
