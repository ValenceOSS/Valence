import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Link } from './Link';

describe('Link', () => {
  it('goes to its address', () => {
    render(<Link href="/films">Films</Link>);
    expect(screen.getByRole('link', { name: 'Films' })).toHaveAttribute('href', '/films');
  });

  it('opens another site in a new tab and says so', () => {
    render(
      <Link href="https://example.com" newTabText="opens in a new tab">
        Docs
      </Link>,
    );
    const link = screen.getByRole('link', { name: /Docs/u });
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'));
  });

  it('keeps a name given straight to it', () => {
    render(
      <Link href="/films/heat" aria-label="Heat, 1995">
        Poster
      </Link>,
    );
    expect(screen.getByRole('link', { name: 'Heat, 1995' })).toBeInTheDocument();
  });

  it('marks where you are', () => {
    render(
      <Link href="/films" current>
        Films
      </Link>,
    );
    expect(screen.getByRole('link', { name: 'Films' })).toHaveAttribute('aria-current', 'page');
  });

  it('hands a plain click to the app', async () => {
    const onNavigate = vi.fn();
    render(
      <Link href="/films" onNavigate={onNavigate}>
        Films
      </Link>,
    );
    await userEvent.click(screen.getByRole('link', { name: 'Films' }));
    expect(onNavigate).toHaveBeenCalledOnce();
  });
});
