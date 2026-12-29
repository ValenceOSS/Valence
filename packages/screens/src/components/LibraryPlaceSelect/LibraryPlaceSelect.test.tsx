import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { LibraryPlaceSelect } from './LibraryPlaceSelect';

const PLACES = [
  { id: 'films', label: 'Films', group: 'This server' },
  { id: 'shows', label: 'Shows', group: 'This server' },
  { id: 'away', label: 'Their films', group: 'Den' },
];

describe('LibraryPlaceSelect', () => {
  it('groups the libraries by where they come from and says the one chosen', async () => {
    const onValueChange = vi.fn();

    render(
      <LibraryPlaceSelect
        label="Which library"
        places={PLACES}
        value="all"
        onValueChange={onValueChange}
        everything="All libraries"
      />,
    );

    await userEvent.click(screen.getByRole('combobox', { name: 'Which library' }));

    expect(await screen.findByRole('group', { name: 'Den' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'All libraries' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('option', { name: 'Their films' }));

    expect(onValueChange).toHaveBeenCalledWith('away');
  });

  it('lists libraries without a place on their own, with no choice of every one', async () => {
    render(
      <LibraryPlaceSelect
        label="Which library"
        places={[{ id: 'films', label: 'Films', group: null }]}
        value="films"
        onValueChange={vi.fn()}
      />,
    );

    await userEvent.click(screen.getByRole('combobox', { name: 'Which library' }));

    expect(await screen.findByRole('option', { name: 'Films' })).toBeInTheDocument();
    expect(screen.queryByRole('group')).not.toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'All libraries' })).not.toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(LibraryPlaceSelect.displayName).toBe('LibraryPlaceSelect');
  });
});
