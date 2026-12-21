import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FILMS } from '@ValenceLabs/screens/testing/FILMS';
import { FilmCard } from '@ValenceLabs/screens/media/FilmCard';

const [film] = FILMS;

describe('FilmCard', () => {
  it('shows the film, poster or wide', () => {
    const { rerender } = render(<FilmCard film={film} />);
    expect(screen.getAllByText('Interstellar').length).toBeGreaterThan(0);
    rerender(<FilmCard film={film} shape="wide" />);
    expect(screen.getAllByText('Interstellar').length).toBeGreaterThan(0);
  });
});
