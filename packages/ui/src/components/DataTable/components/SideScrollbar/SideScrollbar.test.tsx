import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SideScrollbar } from './SideScrollbar';

/**
 * A table's scrolling box, as wide as its space and its rows as wide as given.
 */
const aBox = (rowsWidth: number, spaceWidth = 400) => {
  const box = document.createElement('div');

  Object.defineProperty(box, 'scrollWidth', { value: rowsWidth });
  Object.defineProperty(box, 'clientWidth', { value: spaceWidth });

  return { current: box };
};

describe('SideScrollbar', () => {
  it('leaves nothing behind while the rows fit', () => {
    const { container } = render(<SideScrollbar containerRef={aBox(400)} />);

    expect(container.firstElementChild).toBeNull();
  });

  it('is as wide as the rows once they are wider than their space', () => {
    const { container } = render(<SideScrollbar containerRef={aBox(900)} />);

    expect(container.querySelector('[data-slot="side-scrollbar"] > div')).toHaveStyle({
      width: '900px',
    });
  });

  it('scrolls the table when it is dragged, and follows the table when that scrolls', () => {
    const box = aBox(900);
    const { container } = render(<SideScrollbar containerRef={box} />);
    const bar = container.querySelector<HTMLElement>('[data-slot="side-scrollbar"]');

    if (bar === null) {
      throw new Error('No scrollbar was drawn.');
    }

    bar.scrollLeft = 120;
    fireEvent.scroll(bar);

    expect(box.current.scrollLeft).toBe(120);

    box.current.scrollLeft = 300;
    fireEvent.scroll(box.current);

    expect(bar.scrollLeft).toBe(300);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(SideScrollbar.displayName).toBe('SideScrollbar');
  });
});
