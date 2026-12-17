import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { filmOf } from './filmOf';

const film = filmOf('interstellar');
import { TitleMeta } from './TitleMeta';

describe('TitleMeta', () => {
  it('shows what it says about the film', () => {
    render(<TitleMeta film={film} />);
    expect(screen.getByText(String(film.year))).toBeInTheDocument();
  });
});
