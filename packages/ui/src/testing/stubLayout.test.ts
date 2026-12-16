import { describe, expect, it } from 'vitest';
import './stubLayout';

describe('stubLayout', () => {
  it('gives a range no boxes, so an editor can measure one with nothing laid out', () => {
    const range = document.createRange();
    const boxes = range.getClientRects();

    expect(boxes).toHaveLength(0);
    expect(boxes.item(0)).toBeNull();
    expect([...boxes]).toEqual([]);
    expect(range.getBoundingClientRect()).toMatchObject({ width: 0, height: 0, top: 0, left: 0 });
  });

  it('finds nothing at any point on the page', () => {
    document.body.append(document.createElement('p'));

    expect(document.elementFromPoint(0, 0)).toBeNull();
    expect(document.elementFromPoint(40, 40)).toBeNull();
  });

  it('lets the window be asked to scroll, where there is nothing laid out to scroll', () => {
    expect(() => {
      window.scrollTo({ top: 40 });
      window.scrollTo(0, 40);
      window.scroll(0, 40);
      window.scrollBy(0, 40);
    }).not.toThrow();
    expect(window.scrollY).toBe(0);
  });
});
