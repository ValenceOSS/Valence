import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PhotoViewer } from './PhotoViewer';

const PHOTOS = [
  { id: 'a', src: '/a.webp', large: '/a-big.webp', width: 640, height: 427, alt: 'Raspberries' },
  { id: 'b', src: '/b.webp', width: 427, height: 640, alt: 'A lake' },
];

describe('PhotoViewer', () => {
  it('shows the chosen photo and moves on to the next', () => {
    const onIndexChange = vi.fn();
    render(
      <PhotoViewer
        photos={PHOTOS}
        index={0}
        onIndexChange={onIndexChange}
        onClose={() => undefined}
      />,
    );
    expect(screen.getByRole('img', { name: 'Raspberries' })).toHaveAttribute('src', '/a-big.webp');
    fireEvent.click(screen.getByRole('button', { name: 'Next photo' }));
    expect(onIndexChange).toHaveBeenCalledWith(1);
  });

  it('opens the details beside the photo', () => {
    render(
      <PhotoViewer
        photos={PHOTOS}
        index={1}
        onIndexChange={() => undefined}
        onClose={() => undefined}
        details={(photo) => <p>About {photo.alt}</p>}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Details' }));
    expect(screen.getByText('About A lake')).toBeInTheDocument();
  });

  it('closes from its close button', () => {
    const onClose = vi.fn();
    render(
      <PhotoViewer photos={PHOTOS} index={0} onIndexChange={() => undefined} onClose={onClose} />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalled();
  });
});
