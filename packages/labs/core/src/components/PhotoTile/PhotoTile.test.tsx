import { act, fireEvent, render, screen } from '@testing-library/react';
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
  it('ticks on a long press from a finger without then opening', () => {
    vi.useFakeTimers();
    const onOpen = vi.fn();
    const onToggle = vi.fn();
    render(<PhotoTile photo={PHOTO} onOpen={onOpen} onToggle={onToggle} />);
    const cover = screen.getByRole('button', { name: 'Raspberries on a ledge' });
    fireEvent.pointerDown(cover, { pointerType: 'touch' });
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(onToggle).toHaveBeenCalledWith(false);
    const menu = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    cover.dispatchEvent(menu);
    expect(menu.defaultPrevented).toBe(true);
    fireEvent.pointerUp(cover);
    fireEvent.click(cover);
    expect(onOpen).not.toHaveBeenCalled();
    fireEvent.pointerDown(cover, { pointerType: 'touch' });
    fireEvent.pointerLeave(cover);
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(onToggle).toHaveBeenCalledOnce();
    fireEvent.contextMenu(cover);
    fireEvent.pointerDown(cover, { pointerType: 'mouse' });
    fireEvent.pointerCancel(cover);
    vi.useRealTimers();
  });

  it('fades the photo in over its placeholder once it loads', () => {
    const { container } = render(
      <PhotoTile photo={{ ...PHOTO, kind: 'live', placeholder: 'data:,' }} />,
    );
    const img = container.querySelector('img')!;
    expect(img).not.toHaveAttribute('data-loaded');
    fireEvent.load(img);
    expect(img).toHaveAttribute('data-loaded');
    expect(screen.queryByRole('button', { name: /Select/u })).not.toBeInTheDocument();
  });

  it('marks a burst, and nothing on a plain photo', () => {
    const { container, rerender } = render(
      <PhotoTile photo={{ ...PHOTO, kind: 'burst', favourite: false }} />,
    );
    expect(container.querySelectorAll('svg')).toHaveLength(1);
    rerender(
      <PhotoTile photo={{ ...PHOTO, kind: 'photo', favourite: false }} onOpen={undefined} />,
    );
    expect(container.querySelector('[aria-hidden="true"] svg')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Raspberries on a ledge' }));
  });
});
