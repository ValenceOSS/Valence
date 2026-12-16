const NO_BOXES: DOMRect[] = [];

class NoBoxes implements DOMRectList {
  [index: number]: DOMRect;

  readonly length = 0;

  item(): DOMRect | null {
    return null;
  }

  [Symbol.iterator](): ArrayIterator<DOMRect> {
    return NO_BOXES.values();
  }
}

if (typeof Range !== 'undefined') {
  Object.defineProperty(Range.prototype, 'getClientRects', {
    configurable: true,
    writable: true,
    value: () => new NoBoxes(),
  });

  Object.defineProperty(Range.prototype, 'getBoundingClientRect', {
    configurable: true,
    writable: true,
    value: () => document.createElement('span').getBoundingClientRect(),
  });
}

if (typeof Document !== 'undefined') {
  Object.defineProperty(Document.prototype, 'elementFromPoint', {
    configurable: true,
    writable: true,
    value: () => null,
  });
}

if (typeof window !== 'undefined') {
  for (const move of ['scroll', 'scrollBy', 'scrollTo'] as const) {
    Object.defineProperty(window, move, {
      configurable: true,
      writable: true,
      value: () => undefined,
    });
  }
}
