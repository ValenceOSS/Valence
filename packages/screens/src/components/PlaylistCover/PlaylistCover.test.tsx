import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PlaylistCover } from './PlaylistCover';

const cover = (container: HTMLElement) => container.querySelectorAll('img');

describe('PlaylistCover', () => {
  it('is named for the playlist', () => {
    render(<PlaylistCover name="Sunday morning" albumIds={[]} />);

    expect(screen.getByRole('img', { name: 'Sunday morning' })).toBeInTheDocument();
  });

  it('draws one cover until there are four to make a grid of', () => {
    const { container } = render(<PlaylistCover name="Mix" albumIds={['a', 'b', 'c']} />);

    expect(cover(container)).toHaveLength(1);
  });

  it('draws four covers in a grid once there are four', () => {
    const { container } = render(<PlaylistCover name="Mix" albumIds={['a', 'b', 'c', 'd']} />);

    expect(cover(container)).toHaveLength(4);
  });

  it('draws an empty playlist’s initials in place of a cover', () => {
    const { container } = render(<PlaylistCover name="Christmas Hits" albumIds={[]} />);

    expect(cover(container)).toHaveLength(0);
    expect(screen.getByText('CH')).toBeInTheDocument();
  });

  it('draws the initials in place of a cover that will not load', () => {
    const { container } = render(
      <PlaylistCover name="Sunday morning" albumIds={[]} artwork="https://covers.test/gone.png" />,
    );
    const [image] = cover(container);

    expect(image).toBeDefined();

    if (image !== undefined) {
      fireEvent.error(image);
    }

    expect(cover(container)).toHaveLength(0);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(PlaylistCover.displayName).toBe('PlaylistCover');
  });
});
