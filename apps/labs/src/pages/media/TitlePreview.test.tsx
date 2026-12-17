import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { filmOf } from './filmOf';

const film = filmOf('interstellar');
import { TitlePreview } from './TitlePreview';

describe('TitlePreview', () => {
  it('shows what it says about the film', () => {
    render(<TitlePreview film={film} />);
    expect(screen.getAllByText(film.title).length).toBeGreaterThan(0);
  });
});
