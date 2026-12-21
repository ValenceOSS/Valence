import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FILMS } from '@ValenceLabs/screens/testing/FILMS';
import { TitleMeta } from '@ValenceLabs/screens/media/TitleMeta';

const [film] = FILMS;

describe('TitleMeta', () => {
  it('shows what it says about the film', () => {
    render(<TitleMeta film={film} />);
    expect(screen.getByText(String(film.year))).toBeInTheDocument();
  });
});
