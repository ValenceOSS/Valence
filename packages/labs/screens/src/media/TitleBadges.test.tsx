import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FILMS } from '@ValenceLabs/screens/testing/FILMS';
import { TitleBadges } from '@ValenceLabs/screens/media/TitleBadges';

const [film] = FILMS;

describe('TitleBadges', () => {
  it('shows what it says about the film', () => {
    render(<TitleBadges film={film} />);
    expect(screen.getByText(film.quality[0] ?? '')).toBeInTheDocument();
  });
});
