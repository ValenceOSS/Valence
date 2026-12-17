import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { filmOf } from './filmOf';

const film = filmOf('interstellar');
import { PosterTile } from './PosterTile';

describe('PosterTile', () => {
  it('links to the title and opens it in place when it can', async () => {
    const onOpen = vi.fn();
    render(<PosterTile film={film} onOpen={onOpen} />);
    await userEvent.click(screen.getByRole('link', { name: /Interstellar/u }));
    expect(onOpen).toHaveBeenCalledWith(film);
  });
});
