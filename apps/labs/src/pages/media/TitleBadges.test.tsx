import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { filmOf } from './filmOf';

const film = filmOf('interstellar');
import { TitleBadges } from './TitleBadges';

describe('TitleBadges', () => {
  it('shows what it says about the film', () => {
    render(<TitleBadges film={film} />);
    expect(screen.getByText(film.quality[0] ?? '')).toBeInTheDocument();
  });
});
