import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { filmOf } from './filmOf';

const film = filmOf('interstellar');
import { TitleGenres } from './TitleGenres';

describe('TitleGenres', () => {
  it('shows what it says about the film', () => {
    render(<TitleGenres film={film} />);
    expect(screen.getByText(film.genres[0] ?? '')).toBeInTheDocument();
  });
});
