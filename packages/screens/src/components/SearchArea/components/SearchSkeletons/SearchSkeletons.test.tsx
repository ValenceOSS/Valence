import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SearchSkeletons } from './SearchSkeletons';

describe('SearchSkeletons', () => {
  it('says that a search is under way', () => {
    render(<SearchSkeletons kinds={['films']} />);

    expect(screen.getByRole('status', { name: 'Searching' })).toBeInTheDocument();
  });

  it('heads each kind on its way with its own title', () => {
    render(<SearchSkeletons kinds={['films', 'books', 'artists']} />);

    expect(screen.getByRole('heading', { name: 'Films' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Books' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Artists' })).toBeInTheDocument();
  });

  it('heads a kind as it is told to, where its row is headed otherwise', () => {
    render(<SearchSkeletons kinds={['films']} titles={{ films: 'Movies' }} />);

    expect(screen.getByRole('heading', { name: 'Movies' })).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(SearchSkeletons.displayName).toBe('SearchSkeletons');
  });
});
