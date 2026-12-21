import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PhotoTile } from './PhotoTile';

const PHOTO = {
  id: 'a',
  src: '/a.webp',
  width: 640,
  height: 427,
  alt: 'Raspberries on a ledge',
  kind: 'video',
  duration: '0:42',
  favourite: true,
} as const;

describe('PhotoTile', () => {
  it('opens the photo when not selecting', () => {
    const onOpen = vi.fn();
    const onToggle = vi.fn();
    render(<PhotoTile photo={PHOTO} onOpen={onOpen} onToggle={onToggle} />);
    fireEvent.click(screen.getByRole('button', { name: 'Raspberries on a ledge' }));
    expect(onOpen).toHaveBeenCalledOnce();
    expect(onToggle).not.toHaveBeenCalled();
  });

  it('ticks the photo instead of opening it while selecting', () => {
    const onOpen = vi.fn();
    const onToggle = vi.fn();
    render(<PhotoTile photo={PHOTO} selecting onOpen={onOpen} onToggle={onToggle} />);
    fireEvent.click(screen.getByRole('button', { name: 'Raspberries on a ledge' }), {
      shiftKey: true,
    });
    expect(onToggle).toHaveBeenCalledWith(true);
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('ticks from its corner and says whether it is ticked', () => {
    const onToggle = vi.fn();
    render(<PhotoTile photo={PHOTO} selected onToggle={onToggle} />);
    const check = screen.getByRole('button', { name: 'Select Raspberries on a ledge' });
    expect(check).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(check);
    expect(onToggle).toHaveBeenCalledWith(false);
  });

  it('shows how long a video runs', () => {
    render(<PhotoTile photo={PHOTO} />);
    expect(screen.getByText('0:42')).toBeInTheDocument();
  });
});
