import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { TitleDialog } from '@ValenceLabs/screens/media/TitleDialog';
import { FILMS } from '@ValenceLabs/screens/testing/FILMS';

const CAST = [{ name: 'Amy Adams', role: 'Louise Banks', href: '#/amy' }];

describe('TitleDialog', () => {
  it('shows the film with its people and what is like it', async () => {
    const onClose = vi.fn();
    render(
      <TitleDialog
        film={FILMS[1]}
        like={[FILMS[2]]}
        cast={CAST}
        open
        onClose={onClose}
        onOpen={vi.fn()}
        frame={document.body}
      />,
    );
    expect(await screen.findByRole('dialog', { name: 'Arrival' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Denis Villeneuve' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Amy Adams/u })).toHaveAttribute('href', '#/amy');
    expect(screen.getByRole('link', { name: 'Parasite, 2019' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Add to favourites' }));
    expect(screen.getByRole('button', { name: 'Remove from favourites' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Mark as watched' }));
    expect(screen.getByRole('button', { name: 'Mark as unwatched' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalled();
  });

  it('offers to start again where the film was part watched', async () => {
    render(
      <TitleDialog
        film={FILMS[0]}
        like={[]}
        cast={[]}
        open
        onClose={vi.fn()}
        onOpen={vi.fn()}
        frame={document.body}
      />,
    );
    expect(
      await screen.findAllByRole('button', { name: 'Play from the beginning' }),
    ).not.toHaveLength(0);
  });

  it('closes on Escape', async () => {
    const onClose = vi.fn();
    render(
      <TitleDialog
        film={FILMS[2]}
        like={[]}
        cast={[]}
        open
        onClose={onClose}
        onOpen={vi.fn()}
        frame={document.body}
      />,
    );
    await screen.findByRole('dialog', { name: 'Parasite' });
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });
});
