import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MediaPlayerHeading } from './MediaPlayerHeading';

describe('MediaPlayerHeading', () => {
  it('says what is playing, with its line, a notice and the caller’s actions', () => {
    render(
      <MediaPlayerHeading
        label="Arrival"
        detail="2016 · Film"
        notice={<p>Rated 12</p>}
        actions={<button type="button">Cast</button>}
      />,
    );
    expect(screen.getByText('Arrival')).toBeInTheDocument();
    expect(screen.getByText('2016 · Film')).toBeInTheDocument();
    expect(screen.getByText('Rated 12')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cast' })).toBeInTheDocument();
  });

  it('offers a way back only when it has somewhere to go', () => {
    const onClose = vi.fn();
    const { rerender } = render(<MediaPlayerHeading label="Arrival" />);
    expect(screen.queryByRole('button', { name: 'Back' })).toBeNull();
    rerender(<MediaPlayerHeading label="Arrival" onClose={onClose} />);
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(onClose).toHaveBeenCalled();
  });
});
