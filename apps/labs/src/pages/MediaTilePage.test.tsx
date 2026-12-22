import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MediaTilePage } from './MediaTilePage';

describe('MediaTilePage', () => {
  it('draws its shelves', () => {
    render(<MediaTilePage />);
    expect(screen.getByRole('heading', { name: 'Trending films' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Requested' })).toBeInTheDocument();
  });

  it('says which title was opened', () => {
    render(<MediaTilePage />);
    fireEvent.click(screen.getByRole('button', { name: 'In Rainbows, Radiohead' }));
    expect(screen.getByText('Opened In Rainbows')).toBeInTheDocument();
  });

  it('has a display name', () => {
    expect(MediaTilePage.displayName).toBe('MediaTilePage');
  });
});
