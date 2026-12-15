import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MediaGridSkeleton } from './MediaGridSkeleton';

describe('MediaGridSkeleton', () => {
  it('says what is on its way', () => {
    render(<MediaGridSkeleton size="medium" shape="poster" label="Loading films" />);

    expect(screen.getByRole('status', { name: 'Loading films' })).toBeInTheDocument();
  });

  it('lays its cards out as wide as the grid would at the size chosen', () => {
    render(<MediaGridSkeleton size="large" shape="poster" label="Loading films" />);

    expect(screen.getByRole('status')).toHaveStyle({
      gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
    });
  });

  it('sets a display name so devtools can identify it', () => {
    expect(MediaGridSkeleton.displayName).toBe('MediaGridSkeleton');
  });
});
