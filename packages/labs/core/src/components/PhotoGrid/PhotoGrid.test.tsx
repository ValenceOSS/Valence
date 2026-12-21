import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Photo } from '@ValenceLabs/core/components/PhotoTile/PhotoTile.types';
import { PhotoGrid } from './PhotoGrid';
import type { PhotoGridProps, PhotoGroup } from './PhotoGrid.types';

const photosOf = (prefix: string, count: number): Photo[] =>
  Array.from({ length: count }, (_, n) => ({
    id: `${prefix}${n}`,
    src: `/${prefix}${n}.webp`,
    width: 640,
    height: 427,
    alt: `${prefix} photo ${n}`,
  }));

const GROUPS: PhotoGroup[] = [
  {
    id: 'sat',
    title: 'Saturday 14 June',
    place: 'Lisbon',
    month: 'June',
    year: '2025',
    photos: photosOf('a', 30),
  },
  { id: 'may', title: 'Friday 2 May', month: 'May', year: '2025', photos: photosOf('b', 2) },
];

const Library = (props: Partial<PhotoGridProps>) => {
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  return (
    <PhotoGrid
      groups={GROUPS}
      label="Library"
      selected={selected}
      onSelectedChange={setSelected}
      actions={<span>Share</span>}
      {...props}
    />
  );
};

const bar = () => screen.queryByRole('toolbar');

describe('PhotoGrid', () => {
  beforeEach(() => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(
      DOMRect.fromRect({ x: 0, y: 0, width: 900, height: 680 }),
    );
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(680);
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(900);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('names the library it scrolls through', () => {
    render(<PhotoGrid groups={GROUPS} label="Library" />);
    expect(screen.getByRole('region', { name: 'Library' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Select every/u })).not.toBeInTheDocument();
  });

  it('ticks photos one by one, a run with shift, and clears them', () => {
    render(<Library />);
    fireEvent.click(screen.getByRole('button', { name: 'Select a photo 0' }));
    expect(bar()).toHaveAccessibleName('1 selected');
    fireEvent.click(screen.getByRole('button', { name: 'Select a photo 3' }), { shiftKey: true });
    expect(bar()).toHaveAccessibleName('4 selected');
    fireEvent.click(screen.getByRole('button', { name: 'a photo 5' }));
    expect(bar()).toHaveAccessibleName('5 selected');
    fireEvent.click(screen.getByRole('button', { name: 'a photo 5' }));
    expect(bar()).toHaveAccessibleName('4 selected');
    fireEvent.click(within(bar()!).getByRole('button', { name: 'Clear selection' }));
    expect(bar()).not.toBeInTheDocument();
  });

  it('ticks a whole moment, and clears with Escape', () => {
    render(<Library />);
    fireEvent.click(screen.getByRole('button', { name: 'Select every photo from Friday 2 May' }));
    expect(bar()).toHaveAccessibleName('2 selected');
    fireEvent.click(screen.getByRole('button', { name: 'Deselect every photo from Friday 2 May' }));
    expect(bar()).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Select every photo from Friday 2 May' }));
    fireEvent.keyDown(screen.getByRole('region', { name: 'Library' }), { key: 'Escape' });
    expect(bar()).not.toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole('region', { name: 'Library' }), { key: 'Escape' });
  });

  it('paints ticks across the photos a pressed pointer passes over', () => {
    render(<Library />);
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Select a photo 0' }), {
      pointerType: 'mouse',
      button: 0,
    });
    fireEvent.pointerEnter(screen.getByRole('button', { name: 'a photo 1' }).parentElement!);
    fireEvent.pointerEnter(screen.getByRole('button', { name: 'a photo 2' }).parentElement!);
    expect(bar()).toHaveAccessibleName('2 selected');
    act(() => {
      window.dispatchEvent(new Event('pointerup'));
    });
    fireEvent.pointerEnter(screen.getByRole('button', { name: 'a photo 4' }).parentElement!);
    expect(bar()).toHaveAccessibleName('2 selected');
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Select a photo 3' }), {
      pointerType: 'pen',
      button: 0,
    });
  });

  it('opens a moment out to show every photo, then folds it back', () => {
    render(<Library />);
    expect(screen.queryByRole('button', { name: 'a photo 29' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Show \d+ more from Lisbon/u }));
    expect(screen.getByRole('button', { name: 'a photo 29' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Show less' }));
    expect(screen.queryByRole('button', { name: 'a photo 29' })).not.toBeInTheDocument();
  });

  it('opens a photo when nothing is ticked', () => {
    const onOpen = vi.fn();
    render(<Library onOpen={onOpen} />);
    fireEvent.click(screen.getByRole('button', { name: 'b photo 1' }));
    expect(onOpen).toHaveBeenCalledWith(GROUPS[1]?.photos[1]);
  });

  it('follows the month in view and jumps to one from the rail', () => {
    render(<Library />);
    const region = screen.getByRole('region', { name: 'Library' });
    fireEvent.scroll(region);
    const months = screen.getByRole('navigation', { name: 'Months' });
    fireEvent.click(within(months).getByRole('button', { name: /May 2025/u }));
    expect(within(months).getByRole('button', { name: /May 2025/u })).toHaveAttribute(
      'aria-current',
    );
  });
});
