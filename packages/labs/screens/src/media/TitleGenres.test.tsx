import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FILMS } from '@ValenceLabs/screens/testing/FILMS';
import { TitleGenres } from '@ValenceLabs/screens/media/TitleGenres';

const [film] = FILMS;

describe('TitleGenres', () => {
  it('shows what it says about the film', () => {
    render(<TitleGenres film={film} />);
    expect(screen.getByText(film.genres[0] ?? '')).toBeInTheDocument();
  });
});
