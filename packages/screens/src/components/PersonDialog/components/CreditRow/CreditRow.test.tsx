import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { aCatalogueTitle } from '@ValenceClient/testing/aCatalogueTitle';
import { CreditRow } from './CreditRow';

const credit = (status: 'library' | 'askable') => ({
  ...aCatalogueTitle({
    title: 'Arrival',
    year: 2016,
    standing: { status, mediaId: null, requestId: null, requestState: null },
  }),
  role: 'Louise Banks',
  episodeCount: null,
});

describe('CreditRow', () => {
  it('says the title, the part played in it and the year it came out', () => {
    render(<CreditRow credit={credit('askable')} />);

    expect(screen.getByText('Arrival')).toBeInTheDocument();
    expect(screen.getByText('as Louise Banks')).toBeInTheDocument();
    expect(screen.getByText('2016')).toBeInTheDocument();
  });

  it('says when the library has the title', () => {
    render(<CreditRow credit={credit('library')} />);

    expect(screen.getByText('In library')).toBeInTheDocument();
  });

  it('says nothing of the library when it does not have the title', () => {
    render(<CreditRow credit={credit('askable')} />);

    expect(screen.queryByText('In library')).not.toBeInTheDocument();
  });

  it('opens the title when pressed', async () => {
    const onSelect = vi.fn();
    render(<CreditRow credit={credit('askable')} onSelect={onSelect} />);

    await userEvent.click(screen.getByRole('button', { name: 'Arrival' }));

    expect(onSelect).toHaveBeenCalledOnce();
  });

  it('cannot be pressed when nothing opens it', () => {
    render(<CreditRow credit={credit('askable')} />);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('sets a display name', () => {
    expect(CreditRow.displayName).toBe('CreditRow');
  });
});
