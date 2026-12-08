import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ScrollTrack } from './ScrollTrack';

/**
 * A box that scrolls sideways, as wide as its space and what it holds as wide as given.
 */
const aBox = (scrollWidth: number, clientWidth = 100) => {
  const box = document.createElement('div');

  Object.defineProperty(box, 'scrollWidth', { value: scrollWidth });
  Object.defineProperty(box, 'clientWidth', { value: clientWidth });

  return { current: box };
};

/**
 * The track drawn for a box, its thumb, and the box.
 */
const drawn = (scrollWidth: number, isDisabled = false) => {
  const box = aBox(scrollWidth);
  const { container } = render(<ScrollTrack targetRef={box} isDisabled={isDisabled} />);
  const track = container.querySelector<HTMLElement>('[data-slot="scroll-track"]');
  const thumb = track?.querySelector<HTMLElement>(':scope > div > div') ?? null;

  return { box: box.current, track, thumb };
};

describe('ScrollTrack', () => {
  it('draws nothing while everything fits', () => {
    expect(drawn(100).track).toBeNull();
  });

  it('draws a thumb as wide a share of the track as the box shows of what it holds', () => {
    expect(drawn(400).thumb).toHaveStyle({ width: '25.000%', insetInlineStart: '0.000%' });
  });

  it('moves the thumb as the box is scrolled', () => {
    const { box, thumb } = drawn(400);

    box.scrollLeft = 150;
    fireEvent.scroll(box);

    expect(thumb).toHaveStyle({ insetInlineStart: '37.500%' });
  });

  it('moves the box as the thumb is dragged, thicker while it is held', () => {
    const { box, track, thumb } = drawn(400);

    if (track === null || thumb === null) {
      throw new Error('No track was drawn.');
    }

    Object.defineProperty(track, 'clientWidth', { value: 100 });
    fireEvent.pointerDown(thumb, { pointerId: 1, clientX: 10 });

    expect(thumb.parentElement).toHaveClass('h-2.5');

    fireEvent.pointerMove(thumb, { pointerId: 1, clientX: 20 });

    expect(box.scrollLeft).toBe(40);

    fireEvent.pointerUp(thumb, { pointerId: 1 });

    expect(thumb.parentElement).toHaveClass('h-1');
  });

  it('moves the box a screen towards a press on the track', () => {
    const { box, track } = drawn(400);

    if (track === null) {
      throw new Error('No track was drawn.');
    }

    track.getBoundingClientRect = () => DOMRect.fromRect({ x: 0, y: 0, width: 100, height: 10 });
    fireEvent.pointerDown(track, { clientX: 90 });

    expect(box.scrollLeft).toBe(100);
  });

  it('starts the thumb from the right in a language read from right to left', () => {
    const { box, track, thumb } = drawn(400);

    if (track === null || thumb === null) {
      throw new Error('No track was drawn.');
    }

    box.style.direction = 'rtl';
    document.body.append(box);
    box.scrollLeft = -150;
    fireEvent.scroll(box);

    expect(thumb).toHaveStyle({ insetInlineStart: '37.500%' });

    track.getBoundingClientRect = () => DOMRect.fromRect({ x: 0, y: 0, width: 100, height: 10 });
    fireEvent.pointerDown(track, { clientX: 5 });

    expect(box.scrollLeft).toBe(-250);

    box.remove();
  });

  it('takes no pointer while the box is held still', () => {
    const { box, track } = drawn(400, true);

    if (track === null) {
      throw new Error('No track was drawn.');
    }

    fireEvent.pointerDown(track, { clientX: 90 });

    expect(box.scrollLeft).toBe(0);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ScrollTrack.displayName).toBe('ScrollTrack');
  });
});
