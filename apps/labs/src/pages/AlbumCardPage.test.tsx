import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AlbumCardPage } from './AlbumCardPage';

describe('AlbumCardPage', () => {
  it('draws its albums', () => {
    render(<AlbumCardPage />);
    expect(screen.getByRole('button', { name: /Lisbon/ })).toBeInTheDocument();
  });
});
