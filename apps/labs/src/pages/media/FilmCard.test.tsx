import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { filmOf } from './filmOf';

const film = filmOf('interstellar');
import { FilmCard } from './FilmCard';

describe('FilmCard', () => {
  it('shows the film, poster or wide', () => {
    const { rerender } = render(<FilmCard film={film} />);
    expect(screen.getAllByText('Interstellar').length).toBeGreaterThan(0);
    rerender(<FilmCard film={film} shape="wide" />);
    expect(screen.getAllByText('Interstellar').length).toBeGreaterThan(0);
  });
});
