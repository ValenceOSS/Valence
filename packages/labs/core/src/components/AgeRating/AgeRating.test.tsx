import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AgeRating } from './AgeRating';

describe('AgeRating', () => {
  it('draws a board rating from its artwork, named by the board', () => {
    render(<AgeRating rating="15" system="bbfc" />);
    expect(screen.getByRole('img', { name: /BBFC.*15|15.*BBFC/u })).toBeInTheDocument();
  });

  it('writes a rating with no artwork in a badge', () => {
    render(<AgeRating rating="Unrated" system="mpa" />);
    expect(screen.getByText('Unrated')).toBeInTheDocument();
  });

  it('writes a rating from no known board in a badge, whatever artwork shares its name', () => {
    render(<AgeRating rating="15" system={null} />);
    expect(screen.getByRole('img', { name: 'Rated 15' })).toHaveTextContent('15');
  });

  it('is named in the words it is given', () => {
    render(<AgeRating rating="15" system="bbfc" label="Classé 15" />);
    expect(screen.getByRole('img', { name: 'Classé 15' })).toBeInTheDocument();
  });
});
