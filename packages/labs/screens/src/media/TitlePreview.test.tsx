import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FILMS } from '@ValenceLabs/screens/testing/FILMS';
import { TitlePreview } from '@ValenceLabs/screens/media/TitlePreview';

const [film] = FILMS;

describe('TitlePreview', () => {
  it('shows what it says about the film', () => {
    render(<TitlePreview film={film} />);
    expect(screen.getAllByText(film.title).length).toBeGreaterThan(0);
  });
});
