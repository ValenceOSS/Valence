const CHART_CONTAINER = 'recharts-responsive-container';

const CHART_BOX = { width: 480, height: 240 };

if (typeof HTMLElement !== 'undefined') {
  Object.defineProperty(HTMLElement.prototype, 'getBoundingClientRect', {
    configurable: true,
    writable: true,
    value(this: HTMLElement): DOMRect {
      if (this.classList.contains(CHART_CONTAINER)) {
        return new DOMRect(0, 0, CHART_BOX.width, CHART_BOX.height);
      }

      return Element.prototype.getBoundingClientRect.call(this);
    },
  });
}
