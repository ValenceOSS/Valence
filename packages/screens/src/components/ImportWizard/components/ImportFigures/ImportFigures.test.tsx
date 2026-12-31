import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ImportFigures } from '@ValenceScreens/components/ImportWizard/components/ImportFigures/ImportFigures';

const COUNTS = {
  people: 3,
  libraries: 2,
  items: 120,
  matched: 118,
  unmatched: 2,
  watched: 40,
  resumes: 4,
  plays: 1200,
  favourites: 9,
  ratings: 12,
  playlists: 1,
  collections: 5,
  markers: 60,
};

describe('ImportFigures', () => {
  it('titles the figures and shows each one by its label', () => {
    render(<ImportFigures title="What comes across" counts={COUNTS} />);

    expect(screen.getByText('What comes across')).toBeTruthy();
    expect(screen.getByText('People')).toBeTruthy();
    expect(screen.getByText('1,200')).toBeTruthy();
  });
});
