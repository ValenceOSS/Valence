import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { filmOf } from './filmOf';

const film = filmOf('interstellar');
import { TitleDetails } from './TitleDetails';

describe('TitleDetails', () => {
  it('shows what it says about the film', () => {
    render(<TitleDetails film={film} />);
    expect(screen.getByRole('heading', { name: film.title })).toBeInTheDocument();
    expect(screen.getByText(film.synopsis)).toBeInTheDocument();
  });
});
